import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareTarget,linkedActionProgress} from './planner-view.ts';
test('current and target use common scale and exact signed difference',()=>{
 assert.deepEqual(compareTarget('-50','100'),{actual:-50,wanted:100,difference:-150,actualRatio:-.5,targetRatio:1});
 assert.deepEqual(compareTarget('0','100'),{actual:0,wanted:100,difference:-100,actualRatio:0,targetRatio:1});
 assert.equal(compareTarget('125','100').targetRatio,.8);
});
test('missing or invalid data never produces synthetic progress',()=>{
 for(const a of [undefined,'','NaN','undefined'])assert.equal(compareTarget(a,'100'),null);
 for(const b of [undefined,null,'','0','-1','abc'])assert.equal(compareTarget('50',b),null);
});
test('linked action progress uses only actual saved statuses',()=>{
 assert.deepEqual(linkedActionProgress([{status:'done'},{status:'active'},{status:'open'}]),{complete:1,total:3,ratio:1/3});
 assert.deepEqual(linkedActionProgress([]),{complete:0,total:0,ratio:0});
});
