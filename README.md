# DemandOS

The AI growth engine for destinations.

**Stop guessing. Start converting. Fill the gaps, not the hotspots.**

DemandOS is a hackathon demo for a destination that already knows its famous month, and keeps spending as if that were the only month. It ingests simulated demand signals, scores the gaps a generic campaign would miss, writes a campaign for one of them, and shows the return on every dollar.

The demo destination is **Livingstone / Victoria Falls, Zambia**. Every figure in the seed is synthetic and labelled **Simulated demo data**. Ad platforms and bookings are simulated in the product. There is no login, no live Meta or Google account, and no real booking engine.

**Live demo:** [https://devdennie.github.io/demandos/](https://devdennie.github.io/demandos/)

## The problem

A destination board buys broad ads for Victoria Falls in July and August. Those months fill themselves. The board cannot see that October at Devil's Pool is being searched and not booked, that the rhino walk is quiet in November, or that the museum is empty while the viewpoint queues. When a guest does book, the spend is not tied to the visit, so the board cannot prove the dollar.

DemandOS does three things with that:

1. It puts search interest, crowd level, weather suitability, and bookings on one ledger, by attraction and month.
2. It scores the gap in the open, and it refuses to draft spend for a hotspot.
3. It attributes a simulated booking to the campaign that was launched for that visit (last-click only) and shows spend against revenue.

## Architecture

```
Browser  →  Next.js (port 4317)  →  /api rewrite  →  FastAPI (port 8741)  →  SQLite
                                         │
                                         ├─ scoring.py      pure arithmetic, unit-tested
                                         └─ campaigns.py    template, or an optional model
```

The model, if a key is set, is called only by the API. The browser never sees the key and never calls OpenAI or Anthropic. With no key, the built-in template writes the brief. The same gap always produces the same campaign. If a model call fails, the template is used and the brief says so.

| Piece | Choice |
| --- | --- |
| API | FastAPI, Python 3.11 |
| Data | SQLite via SQLModel, one file at `backend/data/demandos.db` |
| Web | Next.js App Router, TypeScript, Tailwind |
| Chart | Recharts, one chart, on the return screen |
| Campaign copy | Template by default. Optional OpenAI `gpt-4o-mini` or Anthropic |

### The score

```
intent gap      = search interest − booking rate, floored at 0
experience gap  = weather suitability − crowd level, floored at 0
score           = 62% intent gap + 38% experience gap, rounded half up
```

Booking rate is confirmed bookings divided by monthly capacity. Saturation is the average of crowd level and booking rate. At 75 or above the period is a hotspot and is kept off the spend list. A score of 48 or more, below that line, is a growth gap. 28 to 47 is a watch.

Weather suitability is how favourable conditions are for that visit, not a sunshine score. Rain lifts the museum and suppresses the rhino walk.

The seed is built so the lead gap is Devil's Pool in October 2026 (score 71) and the fullest hotspot is the Victoria Falls rainforest walk in August.

## GitHub Pages

The live demo is a static export. GitHub Pages cannot run the FastAPI service, so that build answers `/api` in the browser with the same seed, the same score, and the template campaign generator. Campaigns, launches, and simulated bookings stay in `localStorage`. **Reset demo**, in the banner, clears them.

A push to `main` builds `frontend/` with `NEXT_PUBLIC_STATIC_DEMO=1` and publishes `frontend/out` to the `gh-pages` branch. Pages should serve that branch from its root (`/`). The site is then at [https://devdennie.github.io/demandos/](https://devdennie.github.io/demandos/). Local development is unchanged: `npm run dev` still proxies `/api` to FastAPI on port 8741.

```bash
cd frontend
npm run export
```

The export lands in `frontend/out`, with `basePath` and `assetPrefix` set to `/demandos`. Serve that directory under `/demandos` to preview the Pages site. A `.nojekyll` file is included so Pages serves the Next.js files as they are.

## Run it

You need Python 3.11 and Node.js 22 (or a current Node 20). `backend/.python-version` is 3.12, because that is the Python Vercel runs; the commands below stay on Python 3.11, and the same code runs on both.

From the repository root, two terminals:

```bash
# Terminal 1 — API
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python seed.py
uvicorn app.main:app --host 0.0.0.0 --port 8741
```

```bash
# Terminal 2 — web
cd frontend
npm install
npm run dev
```

Open [http://127.0.0.1:4317](http://127.0.0.1:4317).

`python seed.py` wipes the local database and loads the simulated Livingstone year again. The API also loads that seed on startup if the database is empty. Run the seed command again any time you want a clean demo.

The same commands are wrapped as `make install`, `make seed`, `make api`, `make web`, and `make test`.

### Tests

```bash
cd backend
.venv/bin/pytest
```

The scoring tests pin the arithmetic. The flow test runs the demo with no model key: draft the October pool campaign, refuse a hotspot, launch, attribute three bookings, and check the return crosses into profit.

### Optional model key

Copy `backend/.env.example` to `backend/.env`. Leave both keys empty to keep the template, which is what the demo is designed to run on.

```bash
# one of these, not both required
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...

# auto (default) | openai | anthropic | template
LLM_PROVIDER=auto
```

`LLM_PROVIDER=template` forces the template even if a key is present. Optional model overrides: `OPENAI_MODEL` (default `gpt-4o-mini`) and `ANTHROPIC_MODEL` (default `claude-3-5-haiku-latest`). Restart the API after changing the file. Budgets suggested by a model are brought back into the pilot range of US$400–US$1,200.

## Deploy to Vercel

One Vercel project, imported from this repository, serves the site and the API. `vercel.json` builds Next.js from `frontend/` and FastAPI from `backend/`, then sends `/api` to FastAPI and every other path to Next.js. Do not split this into two projects, and do not set the root directory to `frontend/`.

Local development is unchanged. `npm run dev` still proxies `/api` to port 8741, and `uvicorn` still uses `backend/data/demandos.db`.

On the import screen:

| Setting | Value |
| --- | --- |
| Root Directory | Repository root (`.`). Leave the default. Do not choose `frontend` or `backend`. |
| Framework Preset | Other. If Next.js is preselected, change it to Other. |
| Build Command | Empty |
| Output Directory | Empty |
| Install Command | Empty |
| Environment variables | None |

Leave `OPENAI_API_KEY` and `ANTHROPIC_API_KEY` unset. With no key, campaign copy uses the built-in template. `LLM_PROVIDER=template` is optional; it keeps the template even if a key is added later.

No runtime override is required. The web app is pinned to Node.js 22 (`frontend/.node-version`) and the API to Python 3.12 (`backend/.python-version`).

Deploy, then open the production URL. If the site asks visitors to sign in with Vercel, turn off Deployment Protection for Production so the demo is public.

The hosted database is SQLite at `/tmp/demandos.db`. A cold start creates that file and loads the Livingstone seed. Launching a campaign and recording bookings write to it, so the three-minute demo works on that instance. The file belongs to the instance: a replacement instance starts from the seed again, and two instances do not share a ledger. There is no hosted equivalent of `python seed.py`; a new instance is a clean demo.

## Three-minute demo

Reset first with `python seed.py` if a previous run left campaigns in the ledger.

**0:00 — The brief.** Open the overview. Livingstone already fills July and August. The lead card is Devil's Pool in October, score 71: search interest 92, and only 19% of capacity booked. The card beside it is the August rainforest walk, a hotspot. Say that a generic Falls ad would have bought the full month.

**0:40 — Signals.** Open Signals and choose October 2026. Devil's Pool reads search 92, crowds 28, weather 95, 26 bookings of 140. These four feeds are simulated. The disagreement is visible before any score is applied. The season note says the pool is open and mid-week is quiet.

**1:20 — The score.** Open Opportunities. Read the formula: 62% of the gap between search and bookings, plus 38% of the gap between weather and crowds. Open “Show the arithmetic” on Devil's Pool and recompute 71. The hotspot list, with August at the Falls on top, has no campaign button. DemandOS will not draft spend for a full house.

**1:55 — The campaign.** Build the October Devil's Pool campaign. With no API key the template writes a Google Search brief: “The pool is open. The queues are not.”, a 15% weekday offer, and a US$700 pilot. Launch campaign (simulated). No ad account is called. The US$700 is now spend.

**2:25 — The return.** Open Return. Spend is US$700, attributed revenue is zero, ROI is −100%. That is the honest baseline. Click **Simulate booking** three times. Each click records one typical party at US$320 and credits the whole amount to this campaign (last-click). On the third click the green bar passes the dark bar: US$960 on US$700, ROI +37.1%, US$1.37 back per US$1.

**2:50 — Close.** The dollar was aimed at a gap, not at a famous month that was already full, and the booking is sitting on that campaign. Run `python seed.py` to wipe the ledger and do it again.

## What this demo does not do

No accounts or multi-destination tenancy. No operational tools. No live Meta or Google connection. No real booking engine. No multi-touch attribution. No mobile app. One chart. On the hosted demo, the ledger does not outlive the server instance that wrote it.
