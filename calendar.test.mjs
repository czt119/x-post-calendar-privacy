import test from 'node:test';
import assert from 'node:assert/strict';
import calendar from './extension/calendar.js';

const { key, range, group, status } = calendar;
const now = new Date(2026, 11, 6, 14);
const month = new Date(2026, 11, 1);
const interval = range(month, now);
const post = (id, time) => ({id, author_id:'42', created_at:time.toISOString(), text:'test'});

test('rolling year clips the oldest month and handles leap day', () => {
  const first = range(new Date(2025, 11, 1), now);
  assert.equal(key(new Date(first.start)), '2025-12-06');
  assert.equal(key(new Date(range(new Date(2023, 1, 1), new Date(2024, 1, 29)).start)), '2023-02-28');
  assert.equal(status(new Date(2025, 11, 5), first, new Map(), 'complete'), 'unknown');
  assert.equal(status(new Date(2026, 11, 7), interval, new Map(), 'complete'), 'unknown');
  for (const state of ['empty','error','loading','unknown']) {
    assert.equal(status(month, interval, new Map(), state === 'empty' ? 'complete' : state), state);
  }
});

test('local midnight, exclusive end, newest first, duplicates and references', () => {
  const midnight = new Date(2026, 11, 2);
  const original = post('1', midnight);
  const days = group([original, original, post('2', new Date(+midnight - 1)),
    post('3', new Date(+midnight + 1)), post('4', now), { ...original, id:'5', author_id:'43' },
    ...['quoted','retweeted','replied_to'].map(type => ({ ...original, id:type, referenced_tweets:[{type}] }))
  ], '42', interval);
  assert.deepEqual(days.get('2026-12-02').map(p => p.id), ['3','1']);
  assert.deepEqual(days.get('2026-12-01').map(p => p.id), ['2']);
  assert.equal(days.size, 2);
});
