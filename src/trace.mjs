// trace.mjs — JSONL audit trace of every run + live status file.
// A judge can replay exactly what the agent saw, decided, called and got back.

import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export class Trace {
  constructor(file, runId) {
    this.file = file;
    this.runId = runId;
    this.events = 0;
  }

  async log(event, data = {}) {
    const line = JSON.stringify({ ts: new Date().toISOString(), run: this.runId, event, ...data }) + '\n';
    await mkdir(dirname(this.file), { recursive: true });
    await appendFile(this.file, line, 'utf8');
    this.events += 1;
  }
}

export async function writeStatus(path, status) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify({ ...status, updatedAt: new Date().toISOString() }, null, 2) + '\n', 'utf8');
}
