#!/bin/sh
# Install a verified Contractual native release on macOS or Linux.
set -eu
export LC_ALL=C

release_pattern='^(0|[1-9][0-9]*)[.](0|[1-9][0-9]*)[.](0|[1-9][0-9]*)(-beta[.](0|[1-9][0-9]*))?$'
manifest_url=https://contractual.dev/distribution.tsv
release_url=https://github.com/contractual-dev/contractual/releases/download
scratch=
lock_dir=
backup=
replacement_pending=

fail() {
    printf 'contractual installer: %s\n' "$*" >&2
    exit 1
}

usage() {
    cat <<'USAGE'
Install Contractual on macOS or Linux.

Usage: install.sh [--stable | --beta | --version VERSION] [--install-dir DIR]

By default, installs the stable release when available, otherwise the beta.
Use --version with an exact published version to select an older release.
The install directory defaults to CONTRACTUAL_INSTALL_DIR or $HOME/.local/bin.
USAGE
}

is_release_version() {
    case "$1" in
        ''|*[!0123456789.beta-]*) return 1 ;;
    esac
    printf '%s\n' "$1" | grep -Eq "$release_pattern"
}

cleanup() {
    # A missing staged file means the atomic rename completed. If the final
    # executable has not passed verification, restore the previous file or
    # remove the failed first installation before cleaning up the backup.
    if [ -n "$replacement_pending" ] && [ ! -e "$staged" ]; then
        if [ -L "$target" ] || [ -d "$target" ]; then
            printf 'contractual installer: Could not roll back changed install path %s.\n' "$target" >&2
            if [ -n "$backup" ]; then
                printf 'Original executable retained at %s\n' "$backup" >&2
                scratch=
            fi
        elif [ -n "$backup" ]; then
            if mv -f "$backup" "$target"; then
                printf 'Previous installation restored at %s\n' "$target" >&2
            else
                printf 'contractual installer: Rollback failed. Original executable retained at %s\n' "$backup" >&2
                scratch=
            fi
        elif rm -f "$target"; then
            printf 'Failed installation removed from %s\n' "$target" >&2
        else
            printf 'contractual installer: Could not remove failed installation at %s\n' "$target" >&2
        fi
    fi
    if [ -n "$scratch" ]; then
        rm -rf "$scratch"
    fi
    if [ -n "$lock_dir" ]; then
        rmdir "$lock_dir"
    fi
}

download() {
    # Ignore ~/.curlrc and prevent redirects to non-HTTPS URLs.
    curl -q -fsSL --proto '=https' --proto-redir '=https' -o "$2" -- "$1" ||
        fail "Could not download $1"
}

select_release() {
    invalid_bytes=$(tr -d '\011\012\040-\176' < "$1" | wc -c)
    [ "$invalid_bytes" -eq 0 ] || fail 'Invalid distribution manifest (expected ASCII text).'
    last_byte=$(tail -c 1 "$1" | od -An -tu1 | tr -d '[:space:]')
    [ "$last_byte" = 10 ] || fail 'Invalid distribution manifest (expected LF-terminated lines).'

    # Validate the entire manifest, including rows for platforms and releases
    # other than the one being installed.
    awk -F '\t' -v pattern="$release_pattern" -v mode="$mode" \
        -v requested="$requested" -v installed="$installed" -v hash_field="$hash_field" '
        function invalid() {
            report("Invalid distribution manifest at line " NR ".")
        }
        function report(message) {
            print "contractual installer: " message > "/dev/stderr"
            failed = 1
            exit 1
        }
        function valid_hex(value, size) {
            return length(value) == size && value ~ /^[0-9a-f]+$/
        }
        function is_beta(version) {
            return version ~ /-beta[.]/
        }
        function compare_decimal(a, b) {
            if (length(a) != length(b))
                return length(a) < length(b) ? -1 : 1
            # Force string comparison so large version components stay exact.
            if ("x" a == "x" b)
                return 0
            return "x" a < "x" b ? -1 : 1
        }
        function compare_versions(a, b, ap, bp, i, comparison) {
            split(a, ap, /[.-]/)
            split(b, bp, /[.-]/)
            for (i = 1; i <= 3; i++) {
                comparison = compare_decimal(ap[i], bp[i])
                if (comparison != 0)
                    return comparison
            }
            if (is_beta(a) && is_beta(b))
                return compare_decimal(ap[5], bp[5])
            if (is_beta(a))
                return -1
            if (is_beta(b))
                return 1
            return 0
        }
        NR == 1 {
            if ($0 != "# contractual-distribution-v1") invalid()
            next
        }
        NR == 2 {
            if (NF != 2 || $1 != "stable" ||
                ($2 != "-" && ($2 !~ pattern || is_beta($2)))) invalid()
            stable = $2
            next
        }
        NR == 3 {
            if (NF != 2 || $1 != "beta" ||
                ($2 != "-" && ($2 !~ pattern || !is_beta($2)))) invalid()
            beta = $2
            next
        }
        {
            if (NF != 9 || $1 != "release" || $2 !~ pattern ||
                !valid_hex($3, 40) || ($2 in archive_hashes)) invalid()
            for (i = 4; i <= 9; i++)
                if (!valid_hex($i, 64)) invalid()
            archive_hashes[$2] = $hash_field
            commits[$2] = $3
            if (is_beta($2)) {
                if (latest_beta == "" || compare_versions($2, latest_beta) > 0)
                    latest_beta = $2
            } else if (latest_stable == "" || compare_versions($2, latest_stable) > 0)
                latest_stable = $2
        }
        END {
            if (failed) exit 1
            if (NR < 3 || (stable != "-" && !(stable in archive_hashes)) ||
                (beta != "-" && !(beta in archive_hashes)))
                report("Invalid distribution manifest (missing channel or release).")
            if (stable != (latest_stable == "" ? "-" : latest_stable) ||
                beta != (latest_beta == "" ? "-" : latest_beta))
                report("Invalid distribution manifest (channel must select its highest release).")
            if (mode == "version")
                selected = requested
            else if (mode == "stable")
                selected = stable
            else if (mode == "beta")
                selected = beta
            else
                selected = stable == "-" ? beta : stable
            if (selected == "-")
                report("No release is available for the selected channel. See https://contractual.dev/getting-started/downloads/")
            if (!(selected in archive_hashes))
                report("Release " selected " is not listed in the distribution manifest.")
            if (installed != "" && mode != "version") {
                if (mode == "auto" && !is_beta(installed) && is_beta(selected))
                    report("Refusing to switch installed stable release " installed " to beta automatically. Choose --beta or --version explicitly.")
                if (compare_versions(selected, installed) < 0)
                    report("Refusing to downgrade installed version " installed " to " selected ". Use --version " selected " to choose it explicitly.")
            }
            printf "%s\t%s\t%s\n", selected, commits[selected], archive_hashes[selected]
        }' "$1"
}

main() {
    mode=auto
    requested=
    install_dir=${CONTRACTUAL_INSTALL_DIR:-}
    while [ "$#" -gt 0 ]; do
        case "$1" in
            --help|-h) usage; return 0 ;;
            --stable|--beta)
                [ "$mode" = auto ] || fail 'Choose only one release selector.'
                mode=${1#--}
                shift
                ;;
            --version)
                [ "$mode" = auto ] || fail 'Choose only one release selector.'
                [ "$#" -ge 2 ] || fail '--version requires an exact release version.'
                requested=${2#v}
                is_release_version "$requested" || fail "Invalid release version: $2"
                mode=version
                shift 2
                ;;
            --install-dir)
                [ "$#" -ge 2 ] && [ -n "$2" ] || fail '--install-dir requires a directory.'
                case "$2" in -*) fail '--install-dir requires a directory.' ;; esac
                install_dir=$2
                shift 2
                ;;
            *) fail "Unknown argument: $1. Use --help for usage." ;;
        esac
    done

    case "$(uname -s)" in
        Darwin) os=darwin ;;
        Linux) os=linux ;;
        *) fail 'Unsupported operating system. See https://contractual.dev/getting-started/downloads/ for Windows and manual downloads.' ;;
    esac
    case "$(uname -m)" in
        x86_64|amd64) arch=amd64 ;;
        arm64|aarch64) arch=arm64 ;;
        *) fail 'Unsupported processor architecture. See https://contractual.dev/getting-started/downloads/.' ;;
    esac
    case "$os-$arch" in
        darwin-amd64) hash_field=4 ;;
        darwin-arm64) hash_field=5 ;;
        linux-amd64) hash_field=6 ;;
        linux-arm64) hash_field=7 ;;
    esac

    command -v curl >/dev/null 2>&1 || fail 'curl is required.'
    command -v tar >/dev/null 2>&1 || fail 'tar is required.'
    if command -v sha256sum >/dev/null 2>&1; then
        hash_tool=sha256sum
    elif command -v shasum >/dev/null 2>&1; then
        hash_tool=shasum
    else
        fail 'sha256sum or shasum is required to verify the download.'
    fi

    if [ -z "$install_dir" ]; then
        [ -n "${HOME:-}" ] || fail 'Set HOME or specify --install-dir.'
        install_dir=$HOME/.local/bin
    fi
    case "$install_dir" in
        /*) ;;
        *) install_dir=$PWD/$install_dir ;;
    esac
    mkdir -p "$install_dir" || fail "Could not create install directory: $install_dir"
    install_dir=$(cd "$install_dir" && pwd -P) || fail 'Could not resolve install directory.'
    target=$install_dir/contractual
    previous_command=$(command -v contractual 2>/dev/null || :)

    umask 077
    trap cleanup 0
    trap 'exit 129' HUP
    trap 'exit 130' INT
    trap 'exit 143' TERM
    if mkdir "$install_dir/.contractual-install.lock" 2>/dev/null; then
        lock_dir=$install_dir/.contractual-install.lock
    else
        fail "Another installation may be active in $install_dir (the .contractual-install.lock directory exists or could not be created)."
    fi
    scratch=$(mktemp -d "$install_dir/.contractual-install.XXXXXX") ||
        fail "Could not create a temporary directory in $install_dir"

    installed=
    if [ -L "$target" ]; then
        fail "An existing symlink manages $target. Choose another --install-dir or remove it using its package manager."
    elif [ -e "$target" ]; then
        [ -f "$target" ] && [ -x "$target" ] ||
            fail "An existing non-executable or non-regular file occupies $target."
        installed=$("$target" --version) ||
            fail "Could not determine the installed version at $target."
        is_release_version "$installed" ||
            fail "An existing executable at $target does not report a native release version. Choose another --install-dir or remove it using its package manager."
    fi

    manifest=$scratch/distribution.tsv
    download "$manifest_url" "$manifest"
    select_release "$manifest" > "$scratch/selected.tsv" || exit 1
    IFS=$(printf '\t') read -r version commit expected_hash < "$scratch/selected.tsv"

    archive_name=contractual_${version}_${os}_${arch}.tar.gz
    archive=$scratch/$archive_name
    printf 'Downloading Contractual %s (%s/%s)...\n' "$version" "$os" "$arch"
    download "$release_url/v$version/$archive_name" "$archive"

    if [ "$hash_tool" = sha256sum ]; then
        digest=$(sha256sum < "$archive") || fail 'Could not hash the downloaded archive.'
    else
        digest=$(shasum -a 256 < "$archive") || fail 'Could not hash the downloaded archive.'
    fi
    [ "${digest%% *}" = "$expected_hash" ] ||
        fail 'SHA-256 checksum mismatch. The existing installation is untouched.'

    # Only the exact root binary is extracted. Do not unpack paths, metadata,
    # links, or other archive members into the installation directory.
    tar -tzf "$archive" > "$scratch/archive-members" ||
        fail 'Could not list the verified archive.'
    awk '$0 == "contractual" { found++ } END { exit(found == 1 ? 0 : 1) }' \
        "$scratch/archive-members" || fail 'The archive must contain exactly one contractual binary.'
    tar -tvzf "$archive" contractual > "$scratch/member-info" ||
        fail 'Could not inspect the archive binary.'
    awk 'NR == 1 && substr($0,1,1) == "-" { regular = 1 }
        END { exit(NR == 1 && regular ? 0 : 1) }' "$scratch/member-info" ||
        fail 'The archive binary must be a regular file.'

    staged=$scratch/contractual
    tar -xOzf "$archive" contractual > "$staged" || fail 'Could not extract the binary.'
    [ -s "$staged" ] || fail 'The archive contains an empty binary.'
    chmod 0755 "$staged" || fail 'Could not make the binary executable.'
    actual_version=$("$staged" --version) || fail 'The downloaded binary could not run.'
    [ "$actual_version" = "$version" ] ||
        fail "The downloaded binary reports $actual_version, expected $version."

    # The private temporary directory is on the destination filesystem, so
    # this final rename replaces an existing executable atomically.
    [ ! -d "$target" ] && [ ! -L "$target" ] || fail "The install location changed: $target"
    if [ -n "$installed" ]; then
        [ -f "$target" ] && [ -x "$target" ] || fail "The install location changed: $target"
        saved_version=$("$target" --version) || fail "Could not recheck installed version at $target."
        [ "$saved_version" = "$installed" ] || fail "The installed version changed during download: $target"
        backup=$scratch/previous-contractual
        # Keep the original bytes and metadata even after the destination is
        # replaced. A hard link is preferred where the filesystem supports it.
        ln "$target" "$backup" 2>/dev/null || cp -p "$target" "$backup" ||
            fail "Could not back up the existing installation at $target."
        [ -f "$backup" ] && [ ! -L "$backup" ] || fail 'The existing executable backup is not a regular file.'
    elif [ -e "$target" ]; then
        fail "The install location changed: $target"
    fi

    [ ! -d "$target" ] && [ ! -L "$target" ] || fail "The install location changed: $target"
    replacement_pending=yes
    mv -f "$staged" "$target" || fail "Could not install $target."
    final_version=$("$target" --version) || fail 'The installed binary could not run at its final path.'
    [ "$final_version" = "$version" ] ||
        fail "The installed binary reports $final_version at its final path, expected $version."
    replacement_pending=

    printf 'Installed Contractual %s at %s\n' "$version" "$target"
    printf 'Source commit %s\n' "$commit"
    resolved_command=$(command -v contractual 2>/dev/null || :)
    if [ "$resolved_command" != "$target" ]; then
        if [ -n "$resolved_command" ]; then
            printf 'Warning: contractual on PATH resolves to %s. If it was installed with npm or another package manager, manage it there.\n' "$resolved_command" >&2
        fi
        printf 'Place %s first on your PATH to run the installed binary.\n' "$install_dir"
    elif [ -n "$previous_command" ] && [ "$previous_command" != "$target" ]; then
        printf 'Warning: the new binary now takes precedence over %s on PATH.\n' "$previous_command" >&2
    fi
    printf 'To uninstall, remove the file %s\n' "$target"
}

# Keep this invocation last so a truncated download cannot install anything.
main "$@"
