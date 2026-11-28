// library.mjs — the reference library: one JSON file per archived item.
// Searchable with plain grep; no database to install.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function archiveItem(libraryDir, hash, record) {
  await mkdir(libraryDir, { recursive: true });
  const file = join(libraryDir, `${hash}.json`);
  await writeFile(file, JSON.stringify(record, null, 2) + '\n', 'utf8');
  return file;
}
