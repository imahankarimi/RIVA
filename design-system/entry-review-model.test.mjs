import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveEntryAccounts} from './entry-review-model.ts';
const accounts=[{id:'cash',name:'Cash',type:'asset'},{id:'rev',name:'Sales',type:'revenue'},{id:'cost',name:'Cost',type:'expense'}];
const ids={deposit:'cash',revenue:'rev',expense:'cost',paidFrom:'cash'};
test('income/expense review matches the existing debit and credit accounting mapping',()=>{
 assert.equal(resolveEntryAccounts(accounts,'income',ids).debit.id,'cash');assert.equal(resolveEntryAccounts(accounts,'income',ids).credit.id,'rev');
 assert.equal(resolveEntryAccounts(accounts,'spent',ids).debit.id,'cost');assert.equal(resolveEntryAccounts(accounts,'spent',ids).credit.id,'cash');
});
test('missing, misclassified and stale account identifiers are not valid selections',()=>{
 assert.equal(resolveEntryAccounts(accounts,'income',{...ids,deposit:'rev'}).debit,undefined);
 assert.equal(resolveEntryAccounts(accounts,'spent',{...ids,paidFrom:'old-business'}).credit,undefined);
 assert.equal(resolveEntryAccounts([],'income',ids).debit,undefined);
});
