import test from 'node:test';
import assert from 'node:assert/strict';
import { renderSummary } from './write-test-summary.mjs';

const stats = { expected: 40, unexpected: 0, flaky: 0, skipped: 0, duration: 18399 };
const artifactUrl = 'https://github.com/przebindakamil/poza-szumem/actions/runs/123/artifacts/456';

test('summarizes a clean run and links to the uploaded artifact', () => {
  const summary = renderSummary({ outcome: 'success', report: { stats }, artifactUrl });
  assert.match(summary, /✅ Playwright passed/);
  assert.match(summary, /\| 40 \| 0 \| 0 \| 0 \| 18\.4 s \|/);
  assert.ok(summary.includes(artifactUrl));
});

test('keeps test-step failure visible and does not print raw errors', () => {
  const summary = renderSummary({ outcome: 'failure', report: { stats: { ...stats, unexpected: 1 }, errors: [{ stack: 'raw stack' }] } });
  assert.match(summary, /❌ Playwright failed/);
  assert.match(summary, /\| 40 \| 1 \|/);
  assert.doesNotMatch(summary, /raw stack/);
});

test('distinguishes an early failure from a skipped test step without a JSON report', () => {
  const failed = renderSummary({ outcome: 'failure' });
  assert.match(failed, /❌ Playwright failed/);
  assert.match(failed, /No usable Playwright JSON report/);
  assert.match(renderSummary({ outcome: 'skipped' }), /Test step did not run/);
});

test('surfaces flaky or absent data, without accepting unrelated artifact URLs', () => {
  assert.match(renderSummary({ outcome: 'success', report: { stats: { ...stats, flaky: 2 } } }), /passed with flaky tests/);
  assert.match(renderSummary({ outcome: 'success', artifactUrl: 'https://example.test/invalid' }), /report is unavailable/);
  assert.doesNotMatch(renderSummary({ outcome: 'success', artifactUrl: 'https://example.test/invalid' }), /Download/);
});
