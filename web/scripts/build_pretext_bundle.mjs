import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PRETEXT_VERSION = '0.0.5';

const here = dirname(fileURLToPath(import.meta.url));
const webDir = resolve(here, '..');
const repoRoot = resolve(webDir, '..', '..');
const buildDir = resolve(webDir, '.pretext-build');
const packageEntry = resolve(buildDir, 'package', 'dist', 'layout.js');
const outFile = resolve(webDir, 'vendor', 'pretext.esm.js');
const esbuildExe = resolve(
  repoRoot,
  '_mcp_server',
  'node_modules',
  '@esbuild',
  'win32-x64',
  'esbuild.exe',
);

if (!existsSync(esbuildExe)) {
  throw new Error(`Missing esbuild executable: ${esbuildExe}`);
}

rmSync(buildDir, { recursive: true, force: true });
mkdirSync(buildDir, { recursive: true });
mkdirSync(dirname(outFile), { recursive: true });

const tarball = execFileSync(
  'npm',
  ['pack', `@chenglou/pretext@${PRETEXT_VERSION}`, '--pack-destination', buildDir],
  { encoding: 'utf8' },
).trim();

execFileSync('tar', ['-xzf', resolve(buildDir, tarball), '-C', buildDir], {
  stdio: 'inherit',
});

execFileSync(
  esbuildExe,
  [
    packageEntry,
    '--bundle',
    '--format=esm',
    `--outfile=${outFile}`,
    `--banner:js=// @chenglou/pretext v${PRETEXT_VERSION} vendored for TDPretext_web. Source: npm package @chenglou/pretext@${PRETEXT_VERSION}`,
  ],
  { stdio: 'inherit' },
);

rmSync(buildDir, { recursive: true, force: true });
