# Gudpals multi-source event discovery

This build extends the uploaded Gudpals Next.js application and its Python discovery service. It preserves the existing website, admin styling, six Gudpals categories, Neon `events` table, and manual publish/reject workflow.

## Included in this build

- Delhi NCR-only event discovery (Delhi, New Delhi, Gurugram, Noida, Ghaziabad and Faridabad).
- Configurable minimum audience age (default 50+, with 55+, 60+, 65+, 30+ and 18+ options).
- Search priority: internet search first, approved organiser websites second, third-party platforms third.
- Free-first search adapter (`ddgs`); optional Brave Search and Tavily adapters.
- Optional AI classification using Groq, OpenAI or an OpenAI-compatible endpoint. Deterministic local classification is the default and works without an AI key.
- Source registry seeded from the organisations and platforms shared in the conversation, plus the ability to add HTTPS sources from the admin page.
- Event page extraction for JSON-LD Event data, dates, title, description, location, organiser, image and ticket links.
- Relevance labels: `senior_relevant`, `likely_relevant`, `uncertain`, `other`.
- Temporary discovery batches, session records and compact duplicate fingerprints.
- Best-effort cleanup on admin page exit. Published records in `events` are not deleted.

## Important limitations

1. “Internet-wide” means querying an external search provider's indexed public pages. No tool can guarantee crawling every page on the internet.
2. The generic scraper supports accessible HTML and JSON-LD. JavaScript-only sites, login-gated pages, anti-bot pages and sites that prohibit automated access need a dedicated permitted integration or manual source review.
3. The initial sources are configured from the list supplied in the conversation. A source being listed does not guarantee it currently publishes public Delhi NCR event listings. Every result still needs admin verification.
4. The first implementation uses keyword/age heuristics by default. Optional AI classification is configurable, but AI recommendations are not proof of eligibility.
5. The current API, source management and publish/reject routes are not authenticated. Keep this build on localhost until proper admin authentication and authorization are added. Do not expose these endpoints publicly.
6. Closing a browser tab triggers a best-effort cleanup request. Browser crashes, network loss or process shutdown can prevent unload requests. A later discovery run also cleans the previous temporary batch. For production, add a scheduled server-side stale-session cleanup task.
7. Discovery sessions, source registry entries and compact exclusion fingerprints remain as metadata in Neon. Full unpublished event rows are removed on the next search or page-exit cleanup. Published event rows remain in `events` subject to the existing expiry logic.

## 1. Database migration

1. Open the Neon SQL Editor for the same database used by Gudpals.
2. Back up the database before applying the migration.
3. Run `database/migrations/001_multi_source_discovery.sql` once.
4. The migration adds source/session/evidence/fingerprint tables and the event image field.
5. It copies compact event fingerprints from the current temporary discovery table and clears `event_discoveries`. It does **not** delete rows from the permanent `events` table.

The migration is designed for the `events` and `event_discoveries` schema already present in the uploaded project/conversation. If your live schema has changed, inspect it before running the migration.

## 2. Environment configuration

Copy `python-discovery/.env.example` to `python-discovery/.env` and fill in `DATABASE_URL`.

Copy the root `.env.example` to `.env.local` and fill in the same `DATABASE_URL` plus:

```env
PYTHON_DISCOVERY_API_URL=http://127.0.0.1:8000
```

Search settings in `python-discovery/.env`:

```env
SEARCH_PROVIDER=ddgs
# Optional alternatives: brave or tavily
BRAVE_SEARCH_API_KEY=
TAVILY_API_KEY=
```

AI settings (optional):

```env
AI_PROVIDER=heuristic
# Optional: groq, openai, openai_compatible
GROQ_API_KEY=
OPENAI_API_KEY=
AI_API_KEY=
AI_BASE_URL=
AI_MODEL=
```

For `openai_compatible`, set `AI_API_KEY`, `AI_BASE_URL` and `AI_MODEL`. The default `heuristic` provider needs no paid AI account.

## 3. Install and run Python discovery

From PowerShell:

```powershell
cd D:\gudpalsproj\python-discovery
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
python api.py
```

The Python API runs at `http://127.0.0.1:8000`. You can inspect it at `http://127.0.0.1:8000/docs`.

## 4. Install and run Next.js

Open a second PowerShell terminal:

```powershell
cd D:\gudpalsproj
npm install
npm run dev
```

Open `http://localhost:3000/admin` and use the Event Discovery Review section.

## 5. Admin discovery controls

- Target age defaults to 50+.
- Batch size is 10 or 20.
- Location is fixed to Delhi NCR in this release.
- Official organiser dropdown filters the official fallback source.
- Third-party dropdown filters the third-party fallback source.
- Fallback policy can use internet + organisers + platforms, internet + organisers, or internet + platforms.
- The source registry section accepts additional HTTPS organiser or platform websites.

The search engine always starts with web search. If fewer than the requested number of valid events are found, it tries the selected official organiser sources and then selected third-party sources, according to the fallback policy.

## 6. Discovery lifecycle

- Starting a new search copies compact fingerprints from old temporary discoveries into `event_exclusion_registry`, then removes the previous full discovery rows.
- Published event rows in `events` are retained and checked to avoid rediscovery.
- New results are stored in `event_discoveries` for human review.
- Publish inserts into `events` and marks the discovery Published. Reject marks it Rejected.
- Closing/reloading the admin page sends a best-effort cleanup request. If a discovery job is running, cleanup is scheduled after it finishes.
- The cleanup removes all full discovery rows while preserving published events and compact exclusion fingerprints.

## 7. Security before deployment

The project currently has no admin authentication for all event write routes. The discovery routes are development-only, but the existing publish/reject and event write routes also need authentication, role checks, CSRF protections where applicable, rate limiting and server-side audit identity before public deployment. Do not expose the Python API directly to the internet.

## 8. Testing notes

The Python modules can be syntax-checked with:

```powershell
python -m compileall api.py config discovery sources storage main.py
```

Run the classifier tests with:

```powershell
python test_classifier.py
```

A full Next.js production build requires installing the Node dependencies with `npm install` on your machine. The build environment used to prepare this ZIP could not complete `npm ci`, so a successful Next.js production build is not claimed here.
