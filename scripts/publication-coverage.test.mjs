import test from 'node:test';
import assert from 'node:assert/strict';
import { coverage, warsawDate } from './publication-coverage.mjs';

test('uses Warsaw dates, including midnight and year rollover', () => {
  assert.equal(warsawDate(new Date('2026-07-14T22:30:00Z')), '2026-07-15');
  assert.equal(warsawDate(new Date('2026-12-31T23:30:00Z')), '2027-01-01');
  assert.equal(coverage([], [], '2026-12-30').at(-1).date, '2027-01-05');
});

test('counts only matching calendar entries and dated files as ready', () => {
  const item = (day, status = 'ready') => ({ date: '2026-12-0' + day, title: 'A', category: 'swiat', status });
  const calendar = [item(1), item(3), item(4), item(5, 'draft'), item(6), item(6)];
  const articles = [item(1), item(2), { ...item(4), title: 'B' }, item(5), item(6)];
  assert.deepEqual(coverage(calendar, articles, '2026-12-01').map(day => day.status), [
    'Ready', 'Missing calendar entry', 'Ready in calendar, no article file', 'Calendar and article disagree',
    'Calendar entry not ready', 'Duplicate date', 'No plan or article'
  ]);
});
