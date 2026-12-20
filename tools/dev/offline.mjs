// usage: node offline.mjs <smoke-test.mjs> <check output txt> <check file name>: judge a check's saved output by the suite's own lines
import fs from 'node:fs';
import os from 'node:os';
import nodePath from 'node:path';
const src = fs.readFileSync(process.argv[2], 'utf8'), t = fs.readFileSync(process.argv[3], 'utf8'), name = process.argv[4] || 'standing-check.js';
const r = JSON.parse(t.slice(t.indexOf('evalFile:') + 9));
const a = src.indexOf(`const r = await page2.evaluate(fs.readFileSync(new URL('./${name}'`);
let code = src.slice(a); code = code.slice(code.indexOf('\n') + 1);
// the block ends at the first line that is exactly two spaces and a closing brace
code = code.slice(0, code.search(/^  \}$/m));
let bad = 0;
const check = (ok, msg) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', String(msg).slice(0, ok ? 170 : 1200)); };
new Function('r', 'check', 'console', 'fs', 'os', 'nodePath', code)(r, check, console, fs, os, nodePath);
console.log(bad ? `${bad} failed` : 'all passed');
