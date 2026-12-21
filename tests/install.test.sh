#!/bin/sh
# Exercise the served installer without network access or release mutation.
set -eu
export LC_ALL=C

root=$(cd "$(dirname "$0")/.." && pwd -P)
installer=$root/public/install.sh
tmp=$(mktemp -d "${TMPDIR:-/tmp}/contractual-installer-test.XXXXXX")
trap 'rm -rf "$tmp"' 0
trap 'exit 1' HUP INT TERM

fail() {
    printf 'installer test failed: %s\n' "$*" >&2
    if [ -f "$tmp/output" ]; then cat "$tmp/output" >&2; fi
    exit 1
}

assert_output() {
    grep -Fq -- "$1" "$tmp/output" || fail "Expected output: $1"
}

if command -v sha256sum >/dev/null 2>&1; then
    digest() { sha256sum < "$1" | awk '{ print $1 }'; }
else
    digest() { shasum -a 256 < "$1" | awk '{ print $1 }'; }
fi

real_os=$(uname -s)
real_arch=$(uname -m)
tool_dir=$tmp/tools
fixture=$tmp/fixtures
mkdir -p "$tool_dir" "$fixture"

cat > "$tool_dir/curl" <<'CURL'
#!/bin/sh
set -eu
[ "$#" -eq 10 ]
[ "$1" = -q ] && [ "$2" = -fsSL ]
[ "$3" = --proto ] && [ "$4" = '=https' ]
[ "$5" = --proto-redir ] && [ "$6" = '=https' ]
[ "$7" = -o ] && [ "$9" = -- ]
output=$8
shift 9
url=$1
printf '%s\n' "$url" >> "$INSTALL_TEST_LOG"
case "$url" in
    https://contractual.dev/distribution.tsv)
        source=$INSTALL_TEST_FIXTURE/distribution.tsv
        ;;
    https://github.com/contractual-dev/contractual/releases/download/v*/contractual_*.tar.gz)
        suffix=${url#https://github.com/contractual-dev/contractual/releases/download/v}
        tag=${suffix%%/*}
        filename=${suffix#*/}
        case "$filename" in contractual_"${tag}"_*.tar.gz) ;; *) exit 1 ;; esac
        case "$filename" in */*|*..*) exit 1 ;; esac
        source=$INSTALL_TEST_FIXTURE/$filename
        ;;
    *) printf 'Unexpected URL: %s\n' "$url" >&2; exit 1 ;;
esac
cp "$source" "$output"
CURL

cat > "$tool_dir/uname" <<'UNAME'
#!/bin/sh
case "$1" in
    -s) printf '%s\n' "$INSTALL_TEST_OS" ;;
    -m) printf '%s\n' "$INSTALL_TEST_ARCH" ;;
    *) exit 1 ;;
esac
UNAME
chmod +x "$tool_dir/curl" "$tool_dir/uname"

export INSTALL_TEST_FIXTURE=$fixture INSTALL_TEST_LOG=$tmp/downloads
export INSTALL_TEST_OS=Darwin INSTALL_TEST_ARCH=arm64
export HOME=$tmp/home
mkdir -p "$HOME"
unset CONTRACTUAL_INSTALL_DIR
export PATH=$tool_dir:/usr/bin:/bin:/usr/sbin:/sbin

commit=1234567890abcdef1234567890abcdef12345678

# Different contents per target detect hash-column and URL mapping errors.
make_archives() {
    version=$1
    mkdir -p "$tmp/archive"
    for target in darwin-amd64 darwin-arm64 linux-amd64 linux-arm64; do
        os=${target%-*}
        arch=${target#*-}
        cat > "$tmp/archive/contractual" <<BINARY
#!/bin/sh
case "\$1" in
    --version) printf '%s\\n' '$version' ;;
    --platform) printf '%s\\n' '$target' ;;
    *) exit 1 ;;
esac
BINARY
        chmod +x "$tmp/archive/contractual"
        printf 'Example notice\n' > "$tmp/archive/NOTICE"
        tar -czf "$fixture/contractual_${version}_${os}_${arch}.tar.gz" \
            -C "$tmp/archive" contractual NOTICE
    done
}

release_row() {
    version=$1
    printf 'release\t%s\t%s' "$version" "$commit"
    for target in darwin-amd64 darwin-arm64 linux-amd64 linux-arm64; do
        os=${target%-*}
        arch=${target#*-}
        printf '\t%s' "$(digest "$fixture/contractual_${version}_${os}_${arch}.tar.gz")"
    done
    printf '\t%s\t%s\n' \
        0000000000000000000000000000000000000000000000000000000000000000 \
        1111111111111111111111111111111111111111111111111111111111111111
}

set_channels() {
    {
        printf '# contractual-distribution-v1\nstable\t%s\nbeta\t%s\n' "$1" "$2"
        if [ "$1" != - ]; then
            if [ "$1" != 1.1.0 ]; then release_row 1.1.0; fi
            release_row "$1"
        fi
        if [ "$2" != - ]; then
            if [ "$2" = 1.3.0-beta.10 ]; then release_row 1.3.0-beta.2; fi
            release_row "$2"
        fi
    } > "$fixture/distribution.tsv"
}

run_ok() {
    : > "$INSTALL_TEST_LOG"
    sh "$installer" "$@" > "$tmp/output" 2>&1 || fail "Expected success: $*"
}

run_fail() {
    : > "$INSTALL_TEST_LOG"
    if sh "$installer" "$@" > "$tmp/output" 2>&1; then
        fail "Expected failure: $*"
    fi
}

assert_clean() {
    dir=$1
    for entry in "$dir"/.contractual-install.* "$dir"/.contractual-install.lock; do
        [ ! -e "$entry" ] || fail "Left temporary installation files at $entry"
    done
}

assert_version() {
    [ "$("$1/contractual" --version)" = "$2" ] || fail "Wrong installed version at $1"
    [ ! -e "$1/NOTICE" ] || fail 'Installer extracted an unrelated archive member'
    assert_clean "$1"
}

make_archives 1.1.0
make_archives 1.2.3
make_archives 1.3.0-beta.2
make_archives 1.3.0-beta.10
set_channels 1.2.3 1.3.0-beta.2

# Help and unknown or hostile arguments do not perform downloads.
run_ok --help
assert_output 'Usage: install.sh'
[ ! -s "$INSTALL_TEST_LOG" ] || fail 'Help used the network'
run_fail --version '1.2.3/../bad'
assert_output 'Invalid release version'
[ ! -s "$INSTALL_TEST_LOG" ] || fail 'Invalid version used the network'
run_fail --version 01.2.3
run_fail --version 1.2.3-SNAPSHOT-abcdef
run_fail --stable --beta
run_fail --install-dir
run_fail --install-dir --beta
run_fail --unknown

# Default stable, beta, exact version pin and install-dir precedence.
run_ok
assert_version "$HOME/.local/bin" 1.2.3
assert_output 'Place'
assert_output 'To uninstall, remove the file'
grep -Fxq 'https://github.com/contractual-dev/contractual/releases/download/v1.2.3/contractual_1.2.3_darwin_arm64.tar.gz' "$INSTALL_TEST_LOG" ||
    fail 'Wrong release archive URL'
install_dir=$tmp/custom\ directory\'s
export CONTRACTUAL_INSTALL_DIR=$tmp/ignored-dir
run_ok --beta --install-dir "$install_dir"
assert_version "$install_dir" 1.3.0-beta.2
[ ! -e "$CONTRACTUAL_INSTALL_DIR" ] || fail 'Environment directory overrode explicit option'
run_ok --version v1.1.0 --install-dir "$install_dir"
assert_version "$install_dir" 1.1.0
run_ok --stable
assert_version "$CONTRACTUAL_INSTALL_DIR" 1.2.3
unset CONTRACTUAL_INSTALL_DIR

# Failure to select a channel or pin never changes an installed binary.
set_channels - 1.3.0-beta.2
before=$(digest "$HOME/.local/bin/contractual")
run_fail
assert_output 'Refusing to switch installed stable release'
[ "$(digest "$HOME/.local/bin/contractual")" = "$before" ] || fail 'Stable fallback replaced binary'
run_fail --stable
assert_output 'No release is available'
run_fail --version 9.9.9
assert_output 'is not listed'
beta_dir=$tmp/beta-fallback
run_ok --install-dir "$beta_dir"
assert_version "$beta_dir" 1.3.0-beta.2
run_ok --beta
assert_version "$HOME/.local/bin" 1.3.0-beta.2

# Higher beta number beats a lower one numerically, and automatic downgrade
# is forbidden. Exact pins intentionally allow a downgrade.
{
    printf '# contractual-distribution-v1\nstable\t1.2.3\nbeta\t1.3.0-beta.10\n'
    release_row 1.3.0-beta.10
    release_row 1.2.3
    release_row 1.3.0-beta.2
    release_row 1.1.0
} > "$fixture/distribution.tsv"
run_ok --beta
assert_version "$HOME/.local/bin" 1.3.0-beta.10
before=$(digest "$HOME/.local/bin/contractual")
set_channels 1.2.3 1.3.0-beta.2
run_fail --beta
assert_output 'Refusing to downgrade installed version'
[ "$(digest "$HOME/.local/bin/contractual")" = "$before" ] || fail 'Beta downgrade replaced binary'
run_fail
assert_output 'Refusing to downgrade installed version'
run_ok --version 1.3.0-beta.2
assert_version "$HOME/.local/bin" 1.3.0-beta.2

# All supported uname variants select the correct manifest column and archive.
for spec in 'Darwin x86_64 darwin-amd64' 'Darwin arm64 darwin-arm64' \
    'Linux amd64 linux-amd64' 'Linux aarch64 linux-arm64'; do
    set -- $spec
    INSTALL_TEST_OS=$1 INSTALL_TEST_ARCH=$2
    target=$3
    target_dir=$tmp/target-$target
    run_ok --stable --install-dir "$target_dir"
    assert_version "$target_dir" 1.2.3
    [ "$("$target_dir/contractual" --platform)" = "$target" ] || fail 'Incorrect target'
done
INSTALL_TEST_OS=Windows_NT INSTALL_TEST_ARCH=amd64
run_fail --install-dir "$tmp/unsupported"
assert_output 'Unsupported operating system'
assert_output 'https://contractual.dev/getting-started/downloads/'
[ ! -s "$INSTALL_TEST_LOG" ] || fail 'Unsupported OS downloaded files'
INSTALL_TEST_OS=Linux INSTALL_TEST_ARCH=riscv64
run_fail --install-dir "$tmp/unsupported"
assert_output 'Unsupported processor architecture'
assert_output 'https://contractual.dev/getting-started/downloads/'
[ ! -s "$INSTALL_TEST_LOG" ] || fail 'Unsupported architecture downloaded files'
INSTALL_TEST_OS=Darwin INSTALL_TEST_ARCH=arm64

# Validate the complete manifest. Malformed unrelated rows must fail too.
set_channels 1.2.3 1.3.0-beta.2
cp "$fixture/distribution.tsv" "$tmp/valid-manifest"
guard_dir=$tmp/guard
run_ok --install-dir "$guard_dir"
original_binary=$(digest "$guard_dir/contractual")
expect_manifest_failure() {
    run_fail --install-dir "$guard_dir"
    assert_output 'Invalid distribution manifest'
    [ "$(digest "$guard_dir/contractual")" = "$original_binary" ] || fail 'Malformed manifest replaced binary'
    assert_clean "$guard_dir"
    cp "$tmp/valid-manifest" "$fixture/distribution.tsv"
}
printf 'release\tbroken\n' >> "$fixture/distribution.tsv"
expect_manifest_failure
release_row 1.2.3 >> "$fixture/distribution.tsv"
expect_manifest_failure
awk 'BEGIN { FS=OFS="\t" } $1 == "stable" { $2="9.9.9" } 1' \
    "$tmp/valid-manifest" > "$fixture/distribution.tsv"
expect_manifest_failure
set_channels 1.3.0-beta.2 1.2.3
expect_manifest_failure
set_channels 1.1.0 1.3.0-beta.2
release_row 1.2.3 >> "$fixture/distribution.tsv"
expect_manifest_failure
release_row 1.3.0-beta.10 >> "$fixture/distribution.tsv"
expect_manifest_failure
set_channels - 1.3.0-beta.2
release_row 1.1.0 >> "$fixture/distribution.tsv"
expect_manifest_failure
set_channels 1.2.3 -
release_row 1.3.0-beta.2 >> "$fixture/distribution.tsv"
expect_manifest_failure
awk '{ printf "%s\r\n", $0 }' "$tmp/valid-manifest" > "$fixture/distribution.tsv"
expect_manifest_failure
printf '\000\n' >> "$fixture/distribution.tsv"
expect_manifest_failure
printf '# contractual-distribution-v1\nstable\t-\nbeta\t-' > "$fixture/distribution.tsv"
expect_manifest_failure
set_channels - -
run_fail --install-dir "$guard_dir"
assert_output 'No release is available'
assert_output 'https://contractual.dev/getting-started/downloads/'

# Checksum corruption and download failure retain the old executable.
set_channels 1.2.3 1.3.0-beta.2
archive=$fixture/contractual_1.2.3_darwin_arm64.tar.gz
cp "$archive" "$tmp/good-archive"
printf 'corrupted\n' > "$archive"
run_fail --install-dir "$guard_dir"
assert_output 'SHA-256 checksum mismatch'
[ "$(digest "$guard_dir/contractual")" = "$original_binary" ] || fail 'Corruption replaced binary'
assert_clean "$guard_dir"
rm "$archive"
run_fail --install-dir "$guard_dir"
assert_output 'Could not download'
[ "$(digest "$guard_dir/contractual")" = "$original_binary" ] || fail 'Missing archive replaced binary'
cp "$tmp/good-archive" "$archive"

# A valid manifest digest is insufficient if the archive or binary is wrong.
printf 'not a tar file\n' > "$archive"
set_channels 1.2.3 1.3.0-beta.2
run_fail --install-dir "$guard_dir"
assert_output 'Could not list the verified archive'
printf '#!/bin/sh\nprintf "9.9.9\\n"\n' > "$tmp/archive/contractual"
chmod +x "$tmp/archive/contractual"
tar -czf "$archive" -C "$tmp/archive" contractual
set_channels 1.2.3 1.3.0-beta.2
run_fail --install-dir "$guard_dir"
assert_output 'The downloaded binary reports 9.9.9, expected 1.2.3'
[ "$(digest "$guard_dir/contractual")" = "$original_binary" ] || fail 'Wrong binary installed'
assert_clean "$guard_dir"
tar -czf "$archive" -C "$tmp/archive" contractual contractual
set_channels 1.2.3 1.3.0-beta.2
run_fail --install-dir "$guard_dir"
assert_output 'exactly one contractual binary'
rm "$tmp/archive/contractual"
ln -s NOTICE "$tmp/archive/contractual"
tar -czf "$archive" -C "$tmp/archive" contractual NOTICE
set_channels 1.2.3 1.3.0-beta.2
run_fail --install-dir "$guard_dir"
assert_output 'must be a regular file'
[ "$(digest "$guard_dir/contractual")" = "$original_binary" ] || fail 'Unsafe archive replaced binary'
cp "$tmp/good-archive" "$archive"
set_channels 1.2.3 1.3.0-beta.2

# A binary can execute in the staging directory but fail at the final path.
# A failed update restores the exact previous file and a failed first install
# leaves no executable behind.
rm "$tmp/archive/contractual"
cat > "$tmp/archive/contractual" <<'BINARY'
#!/bin/sh
case "$0" in
    */.contractual-install.*/contractual) printf '1.2.3\n' ;;
    *) printf '9.9.9\n' ;;
esac
BINARY
chmod +x "$tmp/archive/contractual"
tar -czf "$archive" -C "$tmp/archive" contractual
set_channels 1.2.3 1.3.0-beta.2
run_fail --install-dir "$guard_dir"
assert_output 'The installed binary reports 9.9.9 at its final path, expected 1.2.3'
assert_output 'Previous installation restored'
[ "$(digest "$guard_dir/contractual")" = "$original_binary" ] || fail 'Failed final-path verification lost old binary'
assert_version "$guard_dir" 1.2.3
run_fail --install-dir "$tmp/failed-first-install"
assert_output 'at its final path'
assert_output 'Failed installation removed'
[ ! -e "$tmp/failed-first-install/contractual" ] || fail 'Failed first installation left a binary'
assert_clean "$tmp/failed-first-install"
cat > "$tmp/archive/contractual" <<'BINARY'
#!/bin/sh
case "$0" in
    */.contractual-install.*/contractual) printf '1.2.3\n' ;;
    *) exit 27 ;;
esac
BINARY
chmod +x "$tmp/archive/contractual"
tar -czf "$archive" -C "$tmp/archive" contractual
set_channels 1.2.3 1.3.0-beta.2
run_fail --install-dir "$guard_dir"
assert_output 'The installed binary could not run at its final path'
[ "$(digest "$guard_dir/contractual")" = "$original_binary" ] || fail 'Failed final-path execution lost old binary'
assert_version "$guard_dir" 1.2.3
cp "$tmp/good-archive" "$archive"
set_channels 1.2.3 1.3.0-beta.2

# Never overwrite an npm-managed link, directory, or concurrent installation.
link_dir=$tmp/link-dir
mkdir "$link_dir"
ln -s "$guard_dir/contractual" "$link_dir/contractual"
run_fail --install-dir "$link_dir"
assert_output 'existing symlink'
[ -L "$link_dir/contractual" ] || fail 'Existing symlink was replaced'
mkdir "$tmp/dir-target" "$tmp/dir-target/contractual"
run_fail --install-dir "$tmp/dir-target"
assert_output 'non-regular file'
mkdir "$guard_dir/.contractual-install.lock"
run_fail --install-dir "$guard_dir"
assert_output 'Another installation may be active'
[ -d "$guard_dir/.contractual-install.lock" ] || fail 'A foreign lock was removed'
rmdir "$guard_dir/.contractual-install.lock"

# Upgrading with an older npm command on PATH provides actionable guidance.
mkdir "$tmp/npm-bin"
printf '#!/bin/sh\nprintf "npm contractual\\n"\n' > "$tmp/npm-bin/contractual"
chmod +x "$tmp/npm-bin/contractual"
saved_path=$PATH
PATH=$tmp/npm-bin:$PATH
run_ok --install-dir "$tmp/shadowed"
assert_output 'Warning: contractual on PATH resolves to'
assert_output 'npm or another package manager'
assert_output 'To uninstall, remove the file'
PATH=$saved_path

# Standard macOS installations often provide shasum instead of sha256sum.
if command -v shasum >/dev/null 2>&1; then
    shasum_path=$tmp/shasum-path
    mkdir "$shasum_path"
    for utility in sh curl uname awk grep tail od tr wc mkdir chmod mktemp tar gzip mv rm rmdir cp ln cat shasum; do
        ln -s "$(command -v "$utility")" "$shasum_path/$utility"
    done
    PATH=$shasum_path
    run_ok --install-dir "$tmp/shasum-install"
    PATH=$saved_path
    assert_version "$tmp/shasum-install" 1.2.3
fi

# Optional full lifecycle using an actual promoted archive or a local native candidate.
if [ -n "${CONTRACTUAL_TEST_BINARY:-}" ]; then
    [ -x "$CONTRACTUAL_TEST_BINARY" ] || fail 'CONTRACTUAL_TEST_BINARY is not executable'
    candidate=$CONTRACTUAL_TEST_BINARY
    candidate_version=$("$candidate" --version)
    INSTALL_TEST_OS=$real_os INSTALL_TEST_ARCH=$real_arch
    case "$real_os" in Darwin) os=darwin ;; Linux) os=linux ;; *) fail 'Unsupported native test host' ;; esac
    case "$real_arch" in arm64|aarch64) arch=arm64 ;; x86_64|amd64) arch=amd64 ;; *) fail 'Unsupported native test architecture' ;; esac
    native_archive=$fixture/contractual_${candidate_version}_${os}_${arch}.tar.gz
    native_dir=$tmp/native
    if [ -n "${CONTRACTUAL_TEST_ARCHIVE:-}" ]; then
        # Exercise the exact immutable archive and the proposed website index on
        # promotion PRs, before either is advertised by the deployed website.
        cp "$CONTRACTUAL_TEST_ARCHIVE" "$native_archive"
        cp "$root/public/distribution.tsv" "$fixture/distribution.tsv"
        run_ok --install-dir "$native_dir"
    else
        rm "$tmp/archive/contractual"
        cp "$candidate" "$tmp/archive/contractual"
        tar -czf "$native_archive" -C "$tmp/archive" contractual NOTICE
        candidate_hash=$(digest "$native_archive")
        case "$candidate_version" in *-beta.*) stable=-; beta=$candidate_version ;; *) stable=$candidate_version; beta=- ;; esac
        {
            printf '# contractual-distribution-v1\nstable\t%s\nbeta\t%s\nrelease\t%s\t%s' "$stable" "$beta" "$candidate_version" "$commit"
            for i in 1 2 3 4 5 6; do printf '\t%s' "$candidate_hash"; done
            printf '\n'
        } > "$fixture/distribution.tsv"
        run_ok --version "$candidate_version" --install-dir "$native_dir"
    fi
    assert_version "$native_dir" "$candidate_version"
    cmp "$candidate" "$native_dir/contractual" || fail 'Native binary changed during installation'
    project=$tmp/project
    mkdir -p "$project/schemas" "$project/.contractual/snapshots" "$project/.contractual/changesets"
    cat > "$project/contractual.yaml" <<'YAML'
contracts:
  - name: orders
    type: json-schema
    path: schemas/orders.json
YAML
    printf '{"type":"object","properties":{"id":{"type":"string"}},"required":["id"]}\n' > "$project/schemas/orders.json"
    cp "$project/schemas/orders.json" "$project/.contractual/snapshots/orders.json"
    printf '{"orders":{"version":"1.0.0","released":"2026-01-01T00:00:00Z"}}\n' > "$project/.contractual/versions.json"
    (
        cd "$project" || exit 1
        PATH=/nonexistent "$native_dir/contractual" lint --format json || exit 1
        PATH=/nonexistent "$native_dir/contractual" diff || exit 1
        printf '{"type":"object","properties":{"id":{"type":"number"}},"required":["id"]}\n' > schemas/orders.json
        if PATH=/nonexistent "$native_dir/contractual" breaking; then
            exit 1
        else
            [ "$?" -eq 1 ] || exit 1
        fi
        PATH=/nonexistent "$native_dir/contractual" changeset || exit 1
        PATH=/nonexistent "$native_dir/contractual" version --yes --json || exit 1
        PATH=/nonexistent "$native_dir/contractual" diff || exit 1
    ) > "$tmp/native-output" 2>&1 || {
        cat "$tmp/native-output" >&2
        fail 'Installed native binary failed contract lifecycle'
    }
    grep -Eq '"version":[[:space:]]*"2[.]0[.]0"' "$project/.contractual/versions.json" || fail 'Native version registry was not updated'
    cmp "$project/schemas/orders.json" "$project/.contractual/snapshots/orders.json" || fail 'Native snapshot was not updated'
    grep -Fq '[orders] v2.0.0' "$project/CHANGELOG.md" || fail 'Native changelog entry is missing'
    [ -z "$(find "$project/.contractual/changesets" -name '*.md' -type f -print)" ] || fail 'Native changeset was not consumed'
    printf 'Real native candidate installed and exercised (%s).\n' "$candidate_version"
fi

printf 'Installer tests passed.\n'
