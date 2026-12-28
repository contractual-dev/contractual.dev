Contractual runs as a standalone executable on macOS, Linux and Windows. To follow the local guides, you'll also need Git. Consumers who only need a published schema can [install the package directly](/getting-started/consumer/).

## Check your CLI

```sh
contractual --version
contractual project init --help
```

The second command should show `--path`, `--dry-run`, `--name`, `--initial-version` and `--package-name`. It won't create any files.

> **Next beta preview.** The published `0.2.0-beta.0` CLI uses snapshots. These guides register existing schemas in place and use Git approvals. Check the command help as well as the version, since a source build may display the previous release number.

## Try the preview build

For this preview, sign in to GitHub and download `native-ci-release-1` from the [CLI build for PR #144](https://github.com/contractual-dev/contractual/actions/runs/52235801513). The build contains a separate archive for each platform and a `checksums.txt` file.

| Platform | Archive suffix |
| --- | --- |
| macOS on Apple silicon | `darwin_arm64.tar.gz` |
| macOS on Intel | `darwin_amd64.tar.gz` |
| Linux | `linux_amd64.tar.gz` or `linux_arm64.tar.gz` |
| Windows | `windows_amd64.zip` or `windows_arm64.zip` |

Extract the outer ZIP into an empty directory. Compare the SHA-256 of your platform archive with its entry in `checksums.txt`. Extract that archive and put the directory containing `contractual` or `contractual.exe` on your `PATH`. Put it before any older installation.

For example, on Linux x86-64, run these commands from the extracted directory.

```sh
grep 'linux_amd64.tar.gz$' checksums.txt | sha256sum -c -
```

Once the check passes, expose the binary for this shell session.

```sh
mkdir -p bin
tar -xzf contractual_*_linux_amd64.tar.gz -C bin contractual
export PATH="$PWD/bin:$PATH"
contractual project init --help
```

## Build from source

The preview download is temporary. You can also build the same CLI revision with the Go toolchain specified in [go.mod](https://github.com/contractual-dev/contractual/blob/0dc140936c923d683c3f7747ac7aee4cf0bd6471/go.mod).

```sh
git clone https://github.com/contractual-dev/contractual.git contractual-src
cd contractual-src
git fetch origin refs/pull/144/head
git switch --detach 0dc140936c923d683c3f7747ac7aee4cf0bd6471
go build -o ./bin/contractual ./cmd/contractual
export PATH="$PWD/bin:$PATH"
cd ..
contractual project init --help
```

The source example uses a POSIX shell. Go is only needed to build the executable. Once the CLI is on your path, [create your first contract](/getting-started/).
