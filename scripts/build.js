#!/usr/bin/env node
/*
 * DeepTalk build step.
 * Merges every data/gen/<slug>.json file into a single interleaved deck at
 * data/topics.json. Interleaving = round-robin across categories so that
 * consecutive days rotate through different moods instead of 80 of one kind.
 *
 * Run:  node scripts/build.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const GEN = path.join(ROOT, 'data', 'gen');
const OUT = path.join(ROOT, 'data', 'topics.json');

// --- config -------------------------------------------------------------
// Day 1 of the deck. Change this to the date you want the counter to start
// from (YYYY-MM-DD, the couple's "day one").
const START_DATE = process.env.DEEPTALK_START || '2026-07-20';

// Category display order + emoji. Slugs must match data/gen/<slug>.json.
const CATS = [
  { slug: 'origins',   name: 'Origins & Love Story',  emoji: '💞' },
  { slug: 'gratitude', name: 'Gratitude & Wonder',    emoji: '✨' },
  { slug: 'inner',     name: 'Inner Worlds',          emoji: '🧠' },
  { slug: 'play',      name: 'Play & Whimsy',         emoji: '🎲' },
  { slug: 'intimacy',  name: 'Intimacy & Desire',     emoji: '🔥' },
  { slug: 'future',    name: 'Dreams & Future',       emoji: '🚀' },
  { slug: 'money',     name: 'Money & Values',        emoji: '💰' },
  { slug: 'culture',   name: 'Culture & Taste',       emoji: '🎨' },
  { slug: 'conflict',  name: 'Conflict & Repair',     emoji: '⚡' },
  { slug: 'growth',    name: 'Growth & Habits',       emoji: '🌱' },
  { slug: 'family',    name: 'Family & Roots',        emoji: '🌳' },
  { slug: 'world',     name: 'The World & Us',        emoji: '🗞️' },
  { slug: 'bigq',      name: 'Big Questions',         emoji: '🌌' },
  { slug: 'hard',      name: 'Hard Conversations',    emoji: '🕊️' },
];

// --- load ---------------------------------------------------------------
const buckets = [];
const catsPresent = [];
let total = 0;
const seenPrompts = new Set();

for (const c of CATS) {
  const f = path.join(GEN, c.slug + '.json');
  if (!fs.existsSync(f)) { console.warn('· missing', c.slug); continue; }
  let arr;
  try { arr = JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch (e) { console.error('✗ bad JSON in', c.slug, e.message); process.exit(1); }
  if (!Array.isArray(arr)) { console.error('✗ not an array:', c.slug); process.exit(1); }

  // normalize + dedupe within/across categories
  const clean = [];
  for (const t of arr) {
    if (!t || !t.prompt || !t.title) continue;
    const key = (t.prompt || '').trim().toLowerCase().slice(0, 80);
    if (seenPrompts.has(key)) continue;
    seenPrompts.add(key);
    clean.push({
      id: t.id || `${c.slug}-${clean.length + 1}`,
      category: c.name,
      title: String(t.title).trim(),
      prompt: String(t.prompt).trim(),
      followups: Array.isArray(t.followups) ? t.followups.filter(Boolean).slice(0, 4) : [],
      spark: t.spark ? String(t.spark).trim() : '',
      resources: Array.isArray(t.resources)
        ? t.resources.filter(r => r && r.url && r.label).map(r => ({
            type: r.type || 'link', label: String(r.label).trim(), url: String(r.url).trim()
          })).slice(0, 5)
        : [],
    });
  }
  if (!clean.length) { console.warn('· empty', c.slug); continue; }
  buckets.push(clean);
  catsPresent.push({ slug: c.slug, name: c.name, emoji: c.emoji, count: clean.length });
  total += clean.length;
}

// --- interleave (round robin) ------------------------------------------
const deck = [];
const maxLen = Math.max(0, ...buckets.map(b => b.length));
for (let i = 0; i < maxLen; i++) {
  for (const b of buckets) if (i < b.length) deck.push(b[i]);
}

// --- write --------------------------------------------------------------
const out = {
  name: 'DeepTalk',
  version: 1,
  startDate: START_DATE,
  count: deck.length,
  years: +(deck.length / 365).toFixed(2),
  categories: catsPresent.map(({ name, emoji, count }) => ({ name, emoji, count })),
  topics: deck,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 0));

console.log('✓ DeepTalk deck built');
console.log(`  categories : ${catsPresent.length}`);
console.log(`  topics     : ${deck.length}`);
console.log(`  coverage   : ~${out.years} years of daily questions`);
console.log(`  start date : ${START_DATE}`);
console.log(`  output     : data/topics.json`);
if (deck.length < 365) console.warn('  ⚠ under one year of content');
