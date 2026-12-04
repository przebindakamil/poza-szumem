import { appendFile, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const countKeys = ['expected', 'unexpected', 'flaky', 'skipped'];

export function renderSummary({ outcome, report, artifactUrl }) {
  const stats = report?.stats;
  const valid = stats && countKeys.every(key => Number.isSafeInteger(stats[key]) && stats[key] >= 0)
    && Number.isFinite(stats.duration) && stats.duration >= 0;
  let headline = '⚪ Test step did not run';
  if (outcome === 'failure') headline = '❌ Playwright failed';
  else if (outcome === 'success') {
    if (!valid) headline = '⚠️ Playwright exited successfully, but the report is unavailable';
    else if (stats.unexpected) headline = '❌ Playwright report contains unexpected failures';
    else if (!stats.expected && !stats.flaky) headline = '⚠️ No completed Playwright tests';
    else if (stats.flaky) headline = '⚠️ Playwright passed with flaky tests';
    else headline = '✅ Playwright passed';
  }

  const lines = ['## Playwright: desktop and mobile', '', headline, ''];
  if (valid) {
    lines.push(
      '| Expected | Unexpected | Flaky | Skipped | Duration |',
      '| ---: | ---: | ---: | ---: | ---: |',
      '| ' + countKeys.map(key => stats[key]).join(' | ') + ' | ' + (stats.duration / 1000).toFixed(1) + ' s |',
      ''
    );
  } else {
    lines.push('No usable Playwright JSON report. Open the browser job if you need to investigate.', '');
  }
  if (/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/actions\/runs\/\d+\/artifacts\/\d+$/.test(artifactUrl || '')) {
    lines.push('[Download the HTML report and test artifacts](' + artifactUrl + ') (available for 7 days).', '');
  }
  return lines.join('\n') + '\n';
}

async function main(env) {
  if (!env.GITHUB_STEP_SUMMARY) throw new Error('GITHUB_STEP_SUMMARY is required');
  let report;
  if (env.PLAYWRIGHT_SUMMARY_JSON) {
    try {
      report = JSON.parse(await readFile(env.PLAYWRIGHT_SUMMARY_JSON, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
    }
  }
  await appendFile(env.GITHUB_STEP_SUMMARY, renderSummary({
    outcome: env.PLAYWRIGHT_OUTCOME, report, artifactUrl: env.BROWSER_ARTIFACT_URL
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.env);
}
