#!/usr/bin/env node
/** Run all dependency-free design/feature contract tests for either app or
 * the integrated product. No dependency installation, backend calls or live data. */
import { readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const app=process.argv[2];
if(app && !["frontend","webapp"].includes(app)) { console.error("Usage: node design-system/run-tests.mjs [frontend|webapp]");process.exit(2); }
const skip=new Set(["node_modules",".next",".git","exports","fonts","__pycache__"]);
function walk(path){return readdirSync(path,{withFileTypes:true}).flatMap(entry=>{if(entry.isSymbolicLink()||entry.name.startsWith("."))return [];const full=join(path,entry.name);if(entry.isDirectory())return skip.has(entry.name)?[]:walk(full);return /\.test\.(?:mjs|ts)$/.test(entry.name)?[full]:[];});}
const roots=["design-system",...(app?[`${app}/app`,`${app}/components`]:["frontend/app","frontend/components","webapp/app","webapp/components"])];
const files=roots.flatMap(x=>walk(join(root,x))).sort();
if(!files.length){console.error("No contract tests found.");process.exit(1);}
const result=spawnSync(process.execPath,["--experimental-strip-types","--test",...files],{cwd:root,stdio:"inherit"});if(result.error){console.error(result.error.message);process.exit(1);}process.exit(result.status??1);
