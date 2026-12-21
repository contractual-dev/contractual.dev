import assert from 'node:assert/strict';
import test from 'node:test';
import { parseDistribution, windowsInstallScript } from '../src/lib/distribution.mjs';

const header = '# contractual-distribution-v1';
const commit = 'a'.repeat(40);
const hashes = ['b', 'c', 'd', 'e', 'f', '0'].map(char => char.repeat(64));
const row = version => ['release', version, commit, ...hashes].join('\t');
const manifest = (stable, beta, ...rows) => [header, `stable\t${stable}`, `beta\t${beta}`, ...rows].join('\n') + '\n';

test('empty channels are unavailable and supply no download URLs', () => {
  assert.deepEqual(parseDistribution(manifest('-', '-')), {
    stable: null, beta: null, defaultRelease: null, releases: [],
  });
});

test('uses the promoted stable release, otherwise beta, and retains exact historical releases', () => {
  const stable = row('1.0.0');
  const beta = row('1.1.0-beta.3');
  const historical = row('0.9.0-beta.5');
  const distribution = parseDistribution(manifest('1.0.0', '1.1.0-beta.3', historical, beta, stable));
  assert.equal(distribution.defaultRelease.version, '1.0.0');
  assert.equal(distribution.beta.version, '1.1.0-beta.3');
  assert.deepEqual(distribution.releases.map(release => release.version), ['0.9.0-beta.5', '1.1.0-beta.3', '1.0.0']);
  assert.equal(parseDistribution(manifest('-', '1.1.0-beta.3', beta)).defaultRelease.version, '1.1.0-beta.3');
  assert.equal(parseDistribution(manifest('-', '-', historical)).defaultRelease, null);
});

test('download archives match the native release naming and configured checksum order', () => {
  const release = parseDistribution(manifest('-', '0.1.0-beta.6', row('0.1.0-beta.6'))).defaultRelease;
  const base = 'https://github.com/contractual-dev/contractual/releases/download/v0.1.0-beta.6';
  const names = [
    'contractual_0.1.0-beta.6_darwin_amd64.tar.gz',
    'contractual_0.1.0-beta.6_darwin_arm64.tar.gz',
    'contractual_0.1.0-beta.6_linux_amd64.tar.gz',
    'contractual_0.1.0-beta.6_linux_arm64.tar.gz',
    'contractual_0.1.0-beta.6_windows_amd64.zip',
    'contractual_0.1.0-beta.6_windows_arm64.zip',
  ];
  assert.deepEqual(release.archives.map(archive => archive.url), names.map(name => `${base}/${name}`));
  assert.deepEqual(release.archives.map(archive => archive.sha256), hashes);
  assert.equal(release.commit, commit);
  assert.equal(release.checksumsUrl, `${base}/checksums.txt`);
  const powershell = windowsInstallScript(release);
  assert.ok(powershell.includes(`'${hashes[4]}'`));
  assert.ok(powershell.includes(`'${hashes[5]}'`));
  assert.ok(powershell.indexOf('Get-FileHash') < powershell.indexOf('Expand-Archive'));
  assert.ok(powershell.indexOf('Checksum mismatch') < powershell.indexOf('Copy-Item'));
});

test('invalid or inconsistent manifests stop rendering instead of offering unverifiable assets', () => {
  const stable = row('1.0.0');
  const invalid = [
    manifest('-', '-').replace(header, '# invalid version'),
    manifest('-', '-').replaceAll('\n', '\r\n'),
    manifest('-', '-').trimEnd(),
    manifest('1.0.0', '-'),
    manifest('1.0.0-beta.1', '-', row('1.0.0-beta.1')),
    manifest('-', '1.0.0', stable),
    manifest('01.0.0', '-', row('01.0.0')),
    manifest('-', '1.0.0-beta.01', row('1.0.0-beta.01')),
    manifest('-', '-', row('v1.0.0')),
    manifest('1.0.0', '-', stable, stable),
    manifest('1.0.0', '-', stable.replace(commit, 'a'.repeat(39))),
    manifest('1.0.0', '-', stable.replace(hashes[0], hashes[0].toUpperCase())),
    manifest('1.0.0', '-', stable.slice(0, -65)),
    manifest('1.0.0', '-', `${stable}\t${hashes[0]}`),
    manifest('-', '-', 'stable\t-'),
    manifest('-', '-') + '\n',
  ];
  for (const value of invalid) assert.throws(() => parseDistribution(value));
});
