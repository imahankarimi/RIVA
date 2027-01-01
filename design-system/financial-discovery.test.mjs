import { test } from "node:test";
import assert from "node:assert/strict";
import { detectRecurringEvidence, computeDiscoveryFacts } from "./financial-discovery.ts";
const row=(id,date,amount,overrides={})=>({id,date,amount,description:"Merchant",category:"Services",currency:"USD",status:"posted",...overrides});
const now=new Date(2026,5,12,12);
test("recurrence evidence uses latest posted amount, dedupes and projects regular calendar cadence only",()=>{
 const posted=[row("3","2026-06-05",-30),row("1","2026-04-05",-20),row("2","2026-05-05",-25)];
 const result=detectRecurringEvidence([...posted,posted[0],row("future","2026-07-05",-99),row("pending","2026-06-06",-100,{status:"pending"})],now);
 assert.equal(result.length,1);const item=result[0];assert.equal(item.cadence,"monthly");assert.equal(item.item.id,"3");assert.equal(item.observedTotal,75);assert.equal(item.lastChange,5);assert.equal(item.estimatedNext,"2026-07-05");assert.equal(item.monthlyEstimate,30);assert.equal(item.occurrences,3);
});
test("uncertain or expired cadence never advances a missed estimate",()=>{
 const two=detectRecurringEvidence([row("1","2026-05-05",-20),row("2","2026-06-05",-20)],now)[0];assert.equal(two.cadence,"irregular");assert.equal(two.estimatedNext,null);assert.equal(two.monthlyEstimate,null);
 const stale=detectRecurringEvidence([row("1","2026-01-05",-20),row("2","2026-02-05",-20),row("3","2026-03-05",-20)],now)[0];assert.equal(stale.cadence,"monthly");assert.equal(stale.estimatedNext,null);assert.equal(stale.monthlyEstimate,null);
});
test("same day duplicates, currency and category do not generate false patterns",()=>{
 assert.equal(detectRecurringEvidence([row("1","2026-06-05",-20),row("2","2026-06-05",-20),row("3","2026-05-05",-20,{currency:"EUR"}),row("4","2026-05-05",-20,{category:"Food"}),row("5","invalid",-40)],now).length,0);
});
test("weekly and clamped month-end recurrence use observed cadence",()=>{
 const weekly=detectRecurringEvidence([row("1","2026-05-29",-7),row("2","2026-06-05",-7),row("3","2026-06-12",-7)],now)[0];assert.equal(weekly.cadence,"weekly");assert.equal(weekly.estimatedNext,"2026-06-19");assert.equal(weekly.monthlyEstimate,7*52/12);
 const monthEnd=detectRecurringEvidence([row("1","2026-03-31",-10),row("2","2026-04-30",-10),row("3","2026-05-31",-10)],now)[0];assert.equal(monthEnd.cadence,"monthly");assert.equal(monthEnd.estimatedNext,"2026-06-30");
});
test("insights compare complete adjacent months independent of input order and use correct direction per metric",()=>{
 const rows=[row("1","2026-06-10",1000),row("2","2026-05-08",-110),row("3","2026-04-09",-100),row("4","2026-05-20",200),row("5","2026-04-20",100),row("6","2026-05-10",-1000,{status:"pending"}),row("7","2026-04-01",500,{currency:"EUR"})];
 const facts=computeDiscoveryFacts(rows,"2026-04-01",now);const expense=facts.find(x=>x.kind==="expense-trend");const revenue=facts.find(x=>x.kind==="revenue-momentum");assert.equal(expense.amount,110);assert.equal(expense.previous,100);assert.equal(expense.impact,"attention");assert.equal(expense.percentChange,10);assert.equal(revenue.impact,"positive");assert.equal(revenue.amount,200);assert.equal(revenue.percentChange,100);assert.equal(revenue.transactions.length,1);assert.equal(facts[0].kind,"expense-trend");
});
test("no invented zero months, partial comparisons, or favorable status on flat movement",()=>{
 const rows=[row("1","2026-04-02",-50),row("2","2026-05-02",-50)];
 let facts=computeDiscoveryFacts(rows,"2026-04-01",now);const flat=facts.find(x=>x.kind==="expense-trend");assert.equal(flat.trend,"neutral");assert.equal(flat.impact,"observation");assert.equal(flat.percentChange,0);
 facts=computeDiscoveryFacts(rows,"2026-04-02",now);assert.equal(facts.some(x=>x.kind==="expense-trend"),false);
 facts=computeDiscoveryFacts([rows[0],row("3","2026-03-02",-10)],"2026-03-01",now);assert.equal(facts.some(x=>x.kind==="expense-trend"),false);
});
