import test from 'node:test';
import assert from 'node:assert/strict';
import history from './extension/history-data.js';

const empty = { entries:[], paused:false };
const a = { id:'1', handle:'Lin', name:'林夏', preview:'城市步行路线 AI' };
const profile = { kind:'profile', id:'profile:lin', handle:'lin', name:'林夏' };
const before = +new Date(2024, 1, 29, 23, 59);
const after = +new Date(2024, 2, 1, 0, 1);
const visit = (state, post, time) => history.edit(state, { action:'visit', post }, time);
const find = (state, query = '', day, kind = 'all') =>
  history.select(state.entries, kind, history.terms(query), day);

test('repeat visits refresh one local day, retain other days, and deduplicate recent results', () => {
  let state = visit(empty, a, before - 120000);
  state = visit(state, a, before);
  state = visit(state, a, after);
  assert.deepEqual(state.entries.map(e => e.visited), [after, before]);
  assert.equal(find(state).rows.length, 1);
  assert.deepEqual([...find(state).counts], [['2024-03-01', 1], ['2024-02-29', 1]]);
  assert.equal(find(state, '', '2024-02-29').rows[0].visited, before);
  const removed = history.edit(state, {action:'delete', id:a.id, day:'2024-03-01'});
  assert.equal(find(removed).rows[0].visited, before);
  assert.equal(history.edit(state, {action:'delete', id:a.id}).entries.length, 0);
});

test('terms match the same daily snapshot before deduplication, filtering or pagination', () => {
  let state = visit(empty, a, before);
  state = visit(state, {...a, preview:'修改后的预览'}, after);
  state = visit(state, profile, after + 100);
  for (let i = 0; i < 200; i++) state = visit(state, {...a, handle:'other', id:String(10+i)}, after + 200+i);
  assert.equal(find(state, ' @LIN   步行 ai ').rows[0].visited, before);
  assert.equal(find(state, '@li 步行', '2024-03-01').rows.length, 0);
  assert.equal(find(state, '@li 步行', '2024-03-01').counts.get('2024-02-29'), 1);
  assert.equal(find(state, '@lin 修改 步行').rows.length, 0);
  assert.equal(find(state, '林夏', null, 'profile').rows.length, 1);
  assert.equal(find(state, 'lin', null, 'post').rows.length, 1);
  assert.equal(find(state, '.*').rows.length, 0);
});

test('upgrade keeps all legacy rows and pause setting, then evicts only the oldest day', () => {
  const entries = Array.from({length:1000}, (_, i) => ({...a, id:String(i), visited:before-i}));
  const state = history.edit({entries, paused:true}, {action:'upgrade'});
  assert.equal(state.paused, true);
  assert.equal(find(state, '', '2024-02-29', 'post').rows.length, 1000);
  assert.equal(history.edit(state, {action:'upgrade'}), undefined);
  assert.equal(visit(state, a, after), undefined);
  assert.equal(history.edit(state, {action:'clear'}).paused, true);
  const same = visit(history.edit(state, {action:'pause', paused:false}), a, before+10);
  assert.equal(same.entries.at(-1).id, '999');
  const next = visit(same, a, after);
  assert.equal(next.entries.length, 1000);
  assert.equal(next.entries.at(-1).id, '998');
  assert.equal(find(next).rows.length, 999);
});

test('the saved date and local clock survive a change of time zone', () => {
  const entry = {...a, visited:Date.parse('2026-01-01T01:15:00Z'), day:'2025-12-31', offset:480};
  assert.equal(history.stamp(entry).day, '2025-12-31');
  assert.equal(history.localTime(entry).toISOString().slice(0,16), '2025-12-31T17:15');
});
