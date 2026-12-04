import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./publish-queued.mjs', import.meta.url));
const draft = date => ['---', 'title: "Title"', 'excerpt: "Lead"', 'date: "' + date + '"',
  'category: "swiat"', 'author: "Poza Szumem"', 'series: "Test"', '---', '', 'Body', ''].join('\n');

test('distinguishes scheduled skips, existing article, empty queue, and preparation', async () => {
  const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'ps-queue-'));
  const output = path.join(cwd, 'output');
  const fixedDate = 'data:text/javascript,' + encodeURIComponent(
    "const RealDate = Date; globalThis.Date = class extends RealDate { constructor(...args) { super(...(args.length ? args : ['2026-12-04T20:00:00Z'])); } };"
  );
  async function run(event) {
    await fs.writeFile(output, '');
    const p = spawnSync(process.execPath, ['--import', fixedDate, script], {
      cwd, env: { ...process.env, GITHUB_EVENT_NAME: event, GITHUB_OUTPUT: output }, encoding: 'utf8'
    });
    assert.equal(p.status, 0, p.stderr);
    return (await fs.readFile(output, 'utf8')).trim();
  }
  try {
    await fs.mkdir(path.join(cwd, 'content'));
    await fs.mkdir(path.join(cwd, 'planned'));
    assert.equal(await run('schedule'), 'result=outside_window');
    assert.equal(await run('workflow_dispatch'), 'result=empty_queue');
    await fs.writeFile(path.join(cwd, 'content/existing.md'), draft('2026-12-04'));
    await fs.writeFile(path.join(cwd, 'planned/reserve.md'), draft('2026-10-14'));
    assert.equal(await run('workflow_dispatch'), 'result=existing_article');
    await fs.unlink(path.join(cwd, 'content/existing.md'));
    assert.equal(await run('workflow_dispatch'), 'result=prepared');
    assert.match(await fs.readFile(path.join(cwd, 'content/reserve.md'), 'utf8'), /date: "2026-12-04"/);
    await assert.rejects(fs.access(path.join(cwd, 'planned/reserve.md')), { code: 'ENOENT' });
    assert.equal(await run('workflow_dispatch'), 'result=existing_article');
  } finally {
    await fs.rm(cwd, { force: true, recursive: true });
  }
});
