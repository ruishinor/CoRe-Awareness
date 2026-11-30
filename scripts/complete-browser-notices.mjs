import {readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const zipRequire = createRequire(require.resolve('jszip'));
const lieRequire = createRequire(zipRequire.resolve('lie'));
const output = 'dist/third-party-notices.txt';

async function packageFile(resolver, name, file) {
  const manifestPath = resolver.resolve(name + '/package.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const text = await readFile(path.join(path.dirname(manifestPath), file), 'utf8');
  return {version: manifest.version, text};
}

async function notice(resolver, name, file) {
  const {version, text} = await packageFile(resolver, name, file);
  if (!text.trim()) throw new Error('Empty notice for ' + name);
  return '## ' + name + ' - ' + version + '\n\n' + text.trimEnd();
}

const base = await readFile(output, 'utf8');
const zip = await packageFile(require, 'jszip', 'dist/jszip.js');
const zipHeader = zip.text.match(/^\/\*![\s\S]*?\*\//)?.[0];
const zlibHeader = zip.text.replace(/\r\n/g, '\n')
  .match(/^\/\/ \(C\) [^\n]+ Jean-loup Gailly and Mark Adler\n(?:\/\/[^\n]*\n)+/m)?.[0];
if (!zipHeader || !zlibHeader?.includes('This notice may not be removed')) {
  throw new Error('Review JSZip browser distribution notices');
}

const supplemental = [
  await notice(require, 'tailwindcss', 'LICENSE'),
  '# Supplemental notices for the JSZip browser distribution',
  '## JSZip - ' + zip.version + ' distribution header\n\n' + zipHeader,
  await notice(zipRequire, 'pako', 'LICENSE'),
  '## zlib notice in the shipped JSZip browser source\n\n' + zlibHeader.trimEnd(),
  await notice(zipRequire, 'lie', 'license.md'),
  await notice(lieRequire, 'immediate', 'LICENSE.txt'),
  await notice(zipRequire, 'setimmediate', 'LICENSE.txt'),
];

await writeFile(output, [base.trimEnd(), ...supplemental].join('\n\n') + '\n');
