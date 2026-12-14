# Briefcast

**One click from a trending topic to a sourced bilingual brief + short-video script.**

Briefcast is built for bilingual creators who publish daily explainers across platforms. Pick a trending topic (or type your own), and Briefcast gathers candidate sources, then writes — in a single click — an English brief, a Chinese brief （中文简报）, and a timed short-video script with English narration and Chinese subtitles, ready to copy or download as Markdown.

Built for the **Merry Shipmas hackathon, Open build challenge** ("Your idea, your call").

## Try it in 10 seconds (no key needed)

Open `index.html` and click **See a demo**. You get a complete pre-generated example — *"Netflix wins the World Cup: a reported $3.5–4bn takes US rights from Fox after 15 years"* — with the full section structure in both languages, a 6-beat video script, and clearly marked demo sources. No API key, no sign-up.

## How it works

1. **Pick a trending topic.** Live top stories from the Hacker News front page (via the free Algolia API, no key required) appear as one-click topic chips. Or type any topic yourself.
2. **Review candidate sources.** Briefcast searches for related stories and lists them. Remove anything you don't trust — the brief is only allowed to cite from this list.
3. **Generate.** One click produces:
   - **English brief** — Lede / What happened / What people are saying / Numbers & market / Where the disagreement is / What to watch in the next 7–30 days / Sources (numbered, with links)
   - **中文简报** — 导语 / 发生了什么 / 各方怎么说 / 数字与市场 / 分歧在哪里 / 未来7–30天看点 / 来源
   - **Video script** — 6 timed beats for a ~2.5–3 minute video, each with an English narration line and a Chinese subtitle line, plus a suggested bilingual on-screen title
4. **Export.** Copy the EN brief, CN brief or script, or download everything as one Markdown file.

Editorial guardrails are baked into the generation prompt: cite **only** from the provided sources, never invent quotes or figures, label unconfirmed/reported numbers as *reported* （据报） and never present estimates as official results, and surface disagreements between sources instead of silently picking a side.

## Bring your own key (BYOK)

Generation calls an **OpenAI-compatible** chat API directly from your browser. Click **API settings** and pick a preset — OpenAI, DeepSeek, Groq, or Google Gemini (OpenAI-compatible endpoint) — or enter any custom endpoint, then paste your API key and model name.

- Your key is stored **only in your browser's localStorage** and is sent **only** to the endpoint you choose. There is no Briefcast server.
- Any model that can follow a JSON schema works; stronger models write better briefs. The response is parsed tolerantly (code fences and surrounding prose are handled), and API errors are shown with a plain-language explanation.

## Run it locally

No build step, no dependencies. Either open `index.html` directly in a browser, or serve the folder:

```bash
cd shipmas-briefcast
python3 -m http.server 8000
# open http://localhost:8000
```

Serving over HTTP is recommended (some browsers restrict `fetch` from `file://` pages, which would block the trending feed and API calls).

## Architecture

Static single-page app — three files, no framework, no CDN, no external fonts:

| File | What it does |
|---|---|
| `index.html` | Page structure: topic picker, sources, generate, tabbed output, settings dialog |
| `style.css` | All styling (system font stacks incl. PingFang SC / Microsoft YaHei; responsive) |
| `app.js` | Trending + source gathering (HN Algolia), BYOK generation, demo data, EN/中文 UI toggle, rendering, copy/Markdown export |

Data flow: browser → HN Algolia (trending + related stories, free, no key) → browser → your chosen LLM endpoint (your key) → rendered briefs + script. Nothing else leaves the page. If the trending feed is unreachable, Briefcast falls back to a curated starter-topic list plus manual entry.

## Submission checklist (Open build)

Proof required: public repo or live link, a 30-second demo, and one real user outside the event.

- [ ] **Hosting / public repo** — deploy the folder to GitHub Pages (or any static host) and/or make the repo public. *(Needs Catch's go-ahead — not done yet.)*
- [ ] **30-second demo recording** — screen-record: open page → click a trending topic → sources appear → Generate (or See a demo) → flip through EN brief / 中文简报 / script tabs → download Markdown.
- [ ] **One real user** — get one bilingual creator outside the event to try it and keep a screenshot/quote as proof.
- [ ] **ASI:One activation + in-app challenge pick** — unlock the Shipmas app and select Open build. *(Catch/Mick step.)*
- [ ] **Submit before Fri 18 Dec 18:59 AEDT** (deadline is ambiguous between Fri 18 and Sat 19 Dec — be ready for Friday; verify in-app once unlocked).

## License

MIT — do what you like with it.
