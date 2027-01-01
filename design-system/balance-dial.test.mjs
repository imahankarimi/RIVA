import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Compile the actual TS module with the installed frontend toolchain; no DOM,
// backend, external service, or mock production financial data is involved.
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const out = mkdtempSync(join(tmpdir(), 'riva-account-test-'));
after(() => rmSync(out, { recursive: true, force: true }));
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
  fileURLToPath(new URL('./balance-dial.ts', import.meta.url)),
  '--target', 'ES2020', '--module', 'commonjs', '--lib', 'ES2020,DOM', '--skipLibCheck', '--strict', '--outDir', out]);
const {balanceSectors, groupBalanceSectors} = require(join(out, 'balance-dial.js'));
const account = (id, type, balance) => ({id, type, balance});
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);

test('shares are based on absolute available balances, never signed net worth', () => {
  const sectors = balanceSectors([account('a','asset',60),account('b','liability',-30),account('c','asset',10)]);
  close(sectors[0].share,.6); close(sectors[1].share,.3); close(sectors[2].share,.1);
  close(sectors[1].start,.6); close(sectors[2].start,.9);
  const groups = groupBalanceSectors(sectors);
  assert.equal(groups[0].type,'asset'); close(groups[0].share,.7); assert.equal(groups[0].count,2);
  assert.equal(groups[1].type,'liability'); close(groups[1].share,.3);
});
test('unavailable accounts are excluded from denominator but retained for comparison', () => {
  const sectors = balanceSectors([account('a','asset',NaN),account('b','expense',10),account('c','liability',Infinity),account('d','asset',0)]);
  assert.deepEqual(sectors.map(s=>s.available),[false,true,false,true]);
  assert.deepEqual(sectors.map(s=>s.share),[0,1,0,0]);
  const groups=groupBalanceSectors(sectors);
  const asset=groups.find(g=>g.type==='asset'); assert.equal(asset.count,2); assert.equal(asset.available,1); assert.equal(asset.share,0);
  const liability=groups.find(g=>g.type==='liability'); assert.equal(liability.available,0); assert.equal(liability.share,0);
});
test('normalization avoids overflow and preserves small shares', () => {
  const sectors=balanceSectors([account('a','asset',Number.MAX_VALUE),account('b','liability',-Number.MAX_VALUE),account('c','equity',1)]);
  close(sectors[0].share,.5); close(sectors[1].share,.5); assert.ok(sectors[2].share>0); assert.ok(Number.isFinite(sectors[2].share));
});
test('empty and all-zero data do not manufacture a distribution', () => {
  assert.deepEqual(balanceSectors([]),[]); assert.deepEqual(groupBalanceSectors([]),[]);
  const sectors=balanceSectors([account('a','asset',0),account('b','revenue',0),account('c','expense',NaN)]);
  assert.equal(sectors.reduce((n,s)=>n+s.share,0),0); assert.equal(groupBalanceSectors(sectors).reduce((n,g)=>n+g.share,0),0);
});
