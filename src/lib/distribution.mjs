import { readFileSync } from 'node:fs';
import path from 'node:path';

const repository = 'https://github.com/contractual-dev/contractual';
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-beta\.(0|[1-9]\d*))?$/;
const platforms = [
  { os: 'darwin', arch: 'amd64', label: 'macOS (Intel)' },
  { os: 'darwin', arch: 'arm64', label: 'macOS (Apple Silicon)' },
  { os: 'linux', arch: 'amd64', label: 'Linux (x86-64)' },
  { os: 'linux', arch: 'arm64', label: 'Linux (ARM64)' },
  { os: 'windows', arch: 'amd64', label: 'Windows (x86-64)' },
  { os: 'windows', arch: 'arm64', label: 'Windows (ARM64)' },
];

export const installerCommand = 'curl -fsSL https://contractual.dev/install.sh | sh';

function readChannel(row, name) {
  const fields = row?.split('\t') ?? [];
  if (fields.length !== 2 || fields[0] !== name) {
    throw new Error(`Invalid ${name} channel in distribution.tsv`);
  }
  const version = fields[1];
  if (version === '-') return null;
  if (!versionPattern.test(version) || version.includes('-beta.') !== (name === 'beta')) {
    throw new Error(`Invalid ${name} channel version: ${version}`);
  }
  return version;
}

function compareVersions(left, right) {
  const leftParts = versionPattern.exec(left).slice(1).map(part => BigInt(part ?? '0'));
  const rightParts = versionPattern.exec(right).slice(1).map(part => BigInt(part ?? '0'));
  for (let index = 0; index < leftParts.length; index++) {
    if (leftParts[index] > rightParts[index]) return 1;
    if (leftParts[index] < rightParts[index]) return -1;
  }
  return 0;
}

export function parseDistribution(source) {
  if (!source.endsWith('\n') || source.includes('\r')) {
    throw new Error('distribution.tsv must use LF endings and a final newline');
  }
  const [header, stableRow, betaRow, ...releaseRows] = source.slice(0, -1).split('\n');
  if (header !== '# contractual-distribution-v1') {
    throw new Error('Unrecognized distribution.tsv format');
  }
  const stableVersion = readChannel(stableRow, 'stable');
  const betaVersion = readChannel(betaRow, 'beta');
  const releases = new Map();
  const highest = { stable: null, beta: null };
  for (const row of releaseRows) {
    const [kind, version, commit, ...hashes] = row.split('\t');
    if (
      kind !== 'release' ||
      !versionPattern.test(version) ||
      !/^[a-f0-9]{40}$/.test(commit) ||
      hashes.length !== platforms.length ||
      hashes.some(hash => !/^[a-f0-9]{64}$/.test(hash)) ||
      releases.has(version)
    ) {
      throw new Error(`Invalid or duplicate release in distribution.tsv: ${version}`);
    }
    const releaseUrl = `${repository}/releases/tag/v${version}`;
    const downloadBase = `${repository}/releases/download/v${version}`;
    const archives = platforms.map(({ os, arch, label }, index) => {
      const extension = os === 'windows' ? 'zip' : 'tar.gz';
      const name = `contractual_${version}_${os}_${arch}.${extension}`;
      return { os, arch, label, name, sha256: hashes[index], url: `${downloadBase}/${name}` };
    });
    const channel = version.includes('-beta.') ? 'beta' : 'stable';
    if (!highest[channel] || compareVersions(version, highest[channel]) > 0) {
      highest[channel] = version;
    }
    releases.set(version, {
      version,
      commit,
      channel,
      releaseUrl,
      sourceUrl: `${repository}/commit/${commit}`,
      checksumsUrl: `${downloadBase}/checksums.txt`,
      archives,
    });
  }
  for (const version of [stableVersion, betaVersion]) {
    if (version && !releases.has(version)) {
      throw new Error(`Channel points to an unlisted release: ${version}`);
    }
  }
  if (stableVersion !== highest.stable || betaVersion !== highest.beta) {
    throw new Error('Each channel in distribution.tsv must select its highest release');
  }
  const stable = releases.get(stableVersion) ?? null;
  const beta = releases.get(betaVersion) ?? null;
  return { stable, beta, defaultRelease: stable ?? beta, releases: [...releases.values()] };
}

export function assertReleaseHistory(base, current) {
  const currentReleases = new Map(current.releases.map(release => [release.version, release]));
  for (const previous of base.releases) {
    const release = currentReleases.get(previous.version);
    if (
      !release ||
      release.commit !== previous.commit ||
      previous.archives.some((archive, index) => archive.sha256 !== release.archives[index].sha256)
    ) {
      throw new Error(`Previously promoted release ${previous.version} must retain its commit and all six archive checksums`);
    }
  }
}

export function readDistribution() {
  return parseDistribution(readFileSync(path.resolve('public/distribution.tsv'), 'utf8'));
}

export function windowsInstallScript(release) {
  const windows = release.archives.filter(archive => archive.os === 'windows');
  const downloadBase = windows[0].url.slice(0, -windows[0].name.length - 1);
  return [
    "$arch = 'amd64' # Use 'arm64' on Windows ARM64",
    `$version = '${release.version}'`,
    '$expected = @{',
    ...windows.map(archive => `  ${archive.arch} = '${archive.sha256}'`),
    '}',
    "if (-not $expected.ContainsKey($arch)) { throw 'Unsupported architecture' }",
    '$asset = "contractual_${version}_windows_${arch}.zip"',
    `$url = '${downloadBase}/' + $asset`,
    '$work = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())',
    '$installDir = Join-Path $env:LOCALAPPDATA "Contractual/bin"',
    'New-Item -ItemType Directory -Path $work -ErrorAction Stop | Out-Null',
    'try {',
    '  $archive = Join-Path $work $asset',
    '  Invoke-WebRequest -Uri $url -OutFile $archive -ErrorAction Stop',
    '  $actual = (Get-FileHash -LiteralPath $archive -Algorithm SHA256 -ErrorAction Stop).Hash',
    "  if ($actual.ToLowerInvariant() -cne $expected[$arch]) { throw 'Checksum mismatch' }",
    '  Expand-Archive -LiteralPath $archive -DestinationPath $work -ErrorAction Stop',
    '  New-Item -ItemType Directory -Path $installDir -Force -ErrorAction Stop | Out-Null',
    '  Copy-Item -LiteralPath (Join-Path $work "contractual.exe") -Destination $installDir -Force -ErrorAction Stop',
    '} finally {',
    '  Remove-Item -LiteralPath $work -Recurse -Force',
    '}',
    '$env:Path = "$installDir;$env:Path"',
    '$userPath = [Environment]::GetEnvironmentVariable("Path", "User")',
    'if (($userPath -split ";") -notcontains $installDir) {',
    '  [Environment]::SetEnvironmentVariable("Path", "$installDir;$userPath", "User")',
    '}',
    '$installedVersion = & (Join-Path $installDir "contractual.exe") --version',
    'if ($LASTEXITCODE -ne 0 -or $installedVersion -cne $version) { throw "Unexpected CLI version" }',
    '$installedVersion',
  ].join('\n');
}
