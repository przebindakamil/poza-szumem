import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import matter from 'gray-matter';

export function warsawDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now);
  return ['year', 'month', 'day'].map(key => parts.find(part => part.type === key).value).join('-');
}

export function coverage(items, articles, start) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start + 'T12:00:00Z');
    day.setUTCDate(day.getUTCDate() + index);
    const date = day.toISOString().slice(0, 10);
    const entries = items.filter(item => item.date === date);
    const files = articles.filter(article => article.date === date);
    let status;
    if (entries.length > 1 || files.length > 1) status = 'Duplicate date';
    else if (!entries.length) status = files.length ? 'Missing calendar entry' : 'No plan or article';
    else if (entries[0].status !== 'ready') status = 'Calendar entry not ready';
    else if (!files.length) status = 'Ready in calendar, no article file';
    else if (entries[0].title !== files[0].title || entries[0].category !== files[0].category) status = 'Calendar and article disagree';
    else status = 'Ready';
    return { date, status };
  });
}

async function main() {
  const names = (await fs.readdir('content')).filter(name => name.endsWith('.md') && !name.startsWith('_'));
  const articles = await Promise.all(names.map(async name => {
    const { data } = matter(await fs.readFile('content/' + name, 'utf8'));
    return { ...data, date: data.date instanceof Date ? data.date.toISOString().slice(0, 10) : data.date };
  }));
  const { items } = JSON.parse(await fs.readFile('content/schedule.json', 'utf8'));
  const days = coverage(items, articles, warsawDate());
  const ready = days.filter(day => day.status === 'Ready').length;
  const lines = [
    '## Editorial calendar: seven Warsaw dates', '',
    ready + '/7 dates covered by a matching ready entry and article file.', '',
    '| Date | Status |', '| --- | --- |',
    ...days.map(day => '| ' + day.date + ' | ' + day.status + ' |'), '',
    'This reports preparation only, not whether a story has reached the live site or RSS.', ''
  ];
  const output = lines.join('\n') + '\n';
  process.stdout.write(output);
  if (process.env.GITHUB_STEP_SUMMARY) await fs.appendFile(process.env.GITHUB_STEP_SUMMARY, output);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
