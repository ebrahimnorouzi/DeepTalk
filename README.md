# 💬 DeepTalk

**A question a day, for two.** A beautiful little website that hands you and your
partner one thoughtful discussion prompt every day — plus follow-up questions, a
conversation-opening "spark," and links to wander further (books, videos,
Wikipedia, articles, people). Enough content for **three years** of daily talks,
and it reminds you when it's time to refill.

Both of you see the **same question on the same day** (it's picked from the date),
so it works whether you're sitting together or texting from two cities.

> Built to be opened over morning coffee, on a long drive, or on a slow evening in.

---

## ✨ What's inside

- **~1,100 curated prompts** across **14 moods/categories** — three-ish years of daily questions.
- **Deterministic daily card** — the day's question is derived from the date, identical for both partners.
- **Go deeper** — every card has follow-up questions and a "spark" (a fact, quote, or provocation).
- **Wander further** — 2–4 hand-picked links per card (books, YouTube, Wikipedia, news, people, podcasts, Instagram).
- **Moods filter** — in the mood for something playful, tender, or hard? Filter by category.
- **Surprise us** 🎲 — random pull for when you want more than one.
- **Streaks & "we talked"** — a gentle 🔥 counter that lives in your browser.
- **Three visual moods** — 🌙 night, 🌅 dawn, 🌿 forest — pick your vibe.
- **Auto-refill reminder** — a scheduled GitHub Action opens an issue when you're ~60 days from the end.

### The 14 moods
💞 Origins & Love Story · ✨ Gratitude & Wonder · 🧠 Inner Worlds · 🎲 Play & Whimsy ·
🔥 Intimacy & Desire · 🚀 Dreams & Future · 💰 Money & Values · 🎨 Culture & Taste ·
⚡ Conflict & Repair · 🌱 Growth & Habits · 🌳 Family & Roots · 🗞️ The World & Us ·
🌌 Big Questions · 🕊️ Hard Conversations

---

## 🚀 Publish it (GitHub Pages)

The repo already ships a deploy workflow. To go live:

1. Push this repo to GitHub (branch `main` or `master`).
2. In the repo: **Settings → Pages → Build and deployment → Source = GitHub Actions**.
3. The **Deploy DeepTalk to GitHub Pages** workflow runs on every push and publishes the site.
4. Your site will be at **`https://<your-username>.github.io/<repo-name>/`**
   (for this repo: `https://ebrahimnorouzi.github.io/deeptalk/`).

That's it — bookmark it on both phones.

> Prefer zero setup? Because it's a static site, you can also just open `index.html`
> locally, or drop the folder on Netlify/Vercel/Cloudflare Pages.

---

## 🗓️ Set your "day one"

The day counter and daily selection start from a single date. Edit it in
[`scripts/build.js`](scripts/build.js):

```js
const START_DATE = process.env.DEEPTALK_START || '2026-07-20';
```

Set it to your anniversary, the day you start using this, whatever you like — then
rebuild (below). Day 1 = that date.

---

## 🧱 How the content is structured

Source content lives as one file per category in [`data/gen/`](data/gen), e.g.
`data/gen/intimacy.json`. Each entry looks like:

```json
{
  "id": "intimacy-001",
  "category": "Intimacy & Desire",
  "title": "The Space Between",
  "prompt": "Esther Perel says desire needs distance to thrive. When have you felt most drawn to me — during closeness, or a moment of separateness?",
  "followups": ["What quietly kills desire for you?", "How do we keep a little mystery alive?"],
  "spark": "“Fire needs air. Desire needs space.” — Esther Perel",
  "resources": [
    { "type": "book",  "label": "Mating in Captivity — Esther Perel", "url": "https://www.goodreads.com/search?q=Mating+in+Captivity+Esther+Perel" },
    { "type": "video", "label": "Esther Perel · TED", "url": "https://www.youtube.com/results?search_query=Esther+Perel+TED" }
  ]
}
```

The **build step** merges every category file, de-duplicates, and interleaves them
(round-robin) so consecutive days rotate through different moods — the result is
[`data/topics.json`](data/topics.json), which the site loads.

```bash
node scripts/build.js
```

Resource links deliberately favour **search-style URLs** (Goodreads / YouTube /
Google News searches) so they always resolve to relevant results and never rot.

---

## 🔔 When you run out (the refill reminder)

- The site shows a warm "you did it — three years of talking" screen once you pass the last card.
- The **refill reminder** workflow (`.github/workflows/refill-reminder.yml`) runs weekly and,
  when fewer than **60 days** of content remain, opens/updates a GitHub issue with instructions.

**To refill:** add more objects to the files in `data/gen/`, run `node scripts/build.js`,
commit and push. Pages redeploys automatically and the deck extends. Streaks and history are untouched.

You can tune the warning window via the `DEEPTALK_THRESHOLD` env in the workflow.

---

## ⌨️ Handy shortcuts

`←` / `→` previous / next day · `Space` surprise us · `T` back to today.

---

Made for slow evenings & long drives. 💛
