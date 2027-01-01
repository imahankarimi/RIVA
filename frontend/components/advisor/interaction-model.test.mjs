import {test} from 'node:test';
import assert from 'node:assert/strict';
import {goalReadout,executionReadout,formatGoal} from './interaction-model.ts';
test('higher is better: accurate current, target, gap and completion',()=>{
 const g=goalReadout({value:21,target:25,lower:false,unit:'%'});
 assert.equal(g.completion,84);assert.equal(g.distance,4);assert.equal(g.currentPosition,.84);assert.equal(g.targetPosition,1);assert.equal(g.reached,false);
});
test('ceiling: above limit has an exact gap, zero below limit is complete',()=>{
 const g=goalReadout({value:101436,target:95000,lower:true,unit:'$'});assert.equal(g.distance,6436);assert.equal(g.completion,94);assert.equal(g.reached,false);
 assert.deepEqual(goalReadout({value:0,target:500,lower:true,unit:'$'}),{reached:true,distance:0,completion:100,currentPosition:0,targetPosition:1});
});
test('overachievement keeps the target marker visible, invalid data is unavailable',()=>{
 const g=goalReadout({value:125,target:100,lower:false,unit:'units'});assert.equal(g.reached,true);assert.equal(g.targetPosition,.8);assert.equal(g.currentPosition,1);
 assert.equal(goalReadout({value:5,target:0,lower:false,unit:'$'}),null);assert.equal(goalReadout({value:NaN,target:10,lower:false,unit:'$'}),null);
});
test('plan progress counts actual tasks without dividing by zero',()=>{
 assert.deepEqual(executionReadout([{done:true},{done:false},{done:false}]),{total:3,complete:1,remaining:2,percentage:33,nextIndex:1});
 assert.deepEqual(executionReadout([]),{total:0,complete:0,remaining:0,percentage:0,nextIndex:-1});
 assert.equal(formatGoal(4,'%',true),'4 pp');
});
