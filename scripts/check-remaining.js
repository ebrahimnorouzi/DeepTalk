#!/usr/bin/env node
/*
 * Computes how many days of DeepTalk content remain and emits values for the
 * scheduled GitHub Action. When the remaining runway drops below THRESHOLD
 * days, the workflow opens/updates a reminder issue to refill the deck.
 */
const fs = require('fs');
const path = require('path');

const THRESHOLD = Number(process.env.DEEPTALK_THRESHOLD || 60);
const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'data', 'topics.json'), 'utf8'));

const start = new Date(data.startDate + 'T00:00:00');
const now = new Date();
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const dayIndex = Math.floor((midnight(now) - midnight(start)) / 86400000);
const remaining = Math.max(0, data.count - dayIndex - 1);
const low = remaining <= THRESHOLD;

const emit = (k, v) => {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);
};
emit('remaining', remaining);
emit('total', data.count);
emit('used', Math.min(data.count, dayIndex + 1));
emit('low', low ? 'true' : 'false');
emit('threshold', THRESHOLD);

console.log(`DeepTalk: day ${dayIndex + 1} of ${data.count} — ${remaining} days remaining (threshold ${THRESHOLD}).`);
console.log(low ? '⚠ Running low — reminder will be opened.' : '✓ Plenty of runway.');
