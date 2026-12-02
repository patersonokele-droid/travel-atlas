import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';

const root = fileURLToPath(new URL('../', import.meta.url));
const outputDirectory = path.join(root, 'public', 'downloads');
const outputPath = path.join(outputDirectory, 'Atlas-Elsewhere-VSCode.zip');
const ignoredDirectories = new Set(['.git', 'node_modules', 'dist', 'dist-server', '.vite', 'coverage', '.next', '.turbo']);
const files = {};

function shouldInclude(relativePath) {
  const parts = relativePath.split('/');
  const filename = parts.at(-1) || '';
  if (parts.some((part) => ignoredDirectories.has(part))) return false;
  if (relativePath.startsWith('public/downloads/')) return false;
  if (filename === '.env' || (filename.startsWith('.env.') && filename !== '.env.example')) return false;
  if (/\.(zip|7z|rar|pem|p12|pfx|key)$/i.test(filename)) return false;
  if (/\.tsx?$/i.test(filename)) return false;
  if (filename === '.DS_Store' || filename.endsWith('.log')) return false;
  return true;
}

async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);
    const relativePath = path.relative(root, absolutePath).split(path.sep).join('/');
    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name) && relativePath !== 'public/downloads') await collect(absolutePath);
      continue;
    }
    if (!entry.isFile() || !shouldInclude(relativePath)) continue;
    files[`Atlas-Elsewhere/${relativePath}`] = new Uint8Array(await readFile(absolutePath));
  }
}

await collect(root);
await mkdir(outputDirectory, { recursive: true });
const archive = zipSync(files, { level: 6 });
await writeFile(outputPath, archive);
console.log(`Created ${path.relative(root, outputPath)} (${Object.keys(files).length} files, ${(archive.byteLength / 1024 / 1024).toFixed(2)} MiB)`);
