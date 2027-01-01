import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayFraction, chartPercent, goalHistoryPoints, debtPriority } from './planning-data.ts';

test('timeline date positions clamp, including same-day history and future endpoints', () => {
  assert.equal(dayFraction('2026-03-05','2026-03-01','2026-03-11'),.4);
  assert.equal(dayFraction('2026-03-31','2026-03-01','2026-03-11'),1);
  assert.equal(dayFraction('2026-02-01','2026-03-01','2026-03-11'),0);
  assert.equal(dayFraction('2026-03-01','2026-03-01','2026-03-01'),0);
  assert.equal(chartPercent('100','0'),0);
  assert.equal(chartPercent('130','100'),100);
  assert.equal(chartPercent('-20','100'),0);
});
test('goal daily history uses exact minor units and preserves server current balance', () => {
  const points=goalHistoryPoints({start_date:'2026-01-01', starting_amount:'9007199254740993.05', balance:'9007199254740993.28', events:[{date:'2026-01-03', amount:'-0.10'},{date:'2026-01-02',amount:'0.33'},{date:'2026-01-02',amount:'0.00'}]},'2026-01-06');
  assert.equal(points.length,4);
  assert.equal(points[1].balance,'9007199254740993.38');
  assert.equal(points[2].balance,'9007199254740993.28');
  assert.equal(points[3].kind,'current');
  assert.equal(points[3].balance,'9007199254740993.28');
});
test('zero-net days do not invent intraday account balances', () => {
  const points=goalHistoryPoints({start_date:'2026-01-01', starting_amount:'0', balance:'0', events:[{date:'2026-01-02',amount:'1'},{date:'2026-01-02',amount:'-1'}]},'2026-01-02');
  assert.deepEqual(points[1],{key:'2026-01-02', date:'2026-01-02',balance:'0.00',change:'0.00',kind:'activity'});
});
test('repayment strategy excludes settled balances from priority and preserves precision', () => {
  const a={complete:false,interest_rate:'12.5',balance:'9007199254740993.02'}, b={complete:false,interest_rate:'2.0',balance:'9007199254740993.01'}, c={complete:true,interest_rate:'999',balance:'0'};
  const input=[c,a,b];
  assert.deepEqual(debtPriority(input,'snowball'),[b,a,c]);
  assert.deepEqual(debtPriority(input,'avalanche'),[a,b,c]);
  assert.deepEqual(input,[c,a,b]);
});

test('refresh does not retain previous period, workspace, or revoked authorization data', async () => {
  const { retainPlanningSnapshot } = await import('./planning-data.ts');
  const previous={path:'/api/businesses/a/planning/budgets?start=1&end=2',data:{snapshot:'fixture'}};
  assert.deepEqual(retainPlanningSnapshot(previous,previous.path,503),previous.data);
  assert.equal(retainPlanningSnapshot(previous,previous.path,401),undefined);
  assert.equal(retainPlanningSnapshot(previous,previous.path,403),undefined);
  assert.equal(retainPlanningSnapshot(previous,previous.path,404),undefined);
  assert.equal(retainPlanningSnapshot(previous,'/api/businesses/b/planning/budgets?start=1&end=2',503),undefined);
  assert.equal(retainPlanningSnapshot(previous,'/api/businesses/a/planning/budgets?start=3&end=4'),undefined);
});
