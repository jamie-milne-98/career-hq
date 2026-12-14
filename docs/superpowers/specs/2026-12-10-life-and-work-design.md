# Life tracker build plan

Dec 10, 2026 · @Jamie

## Summary

You'll run two separate apps that never share data: **My Odyssey** for your personal life, which is the Life RPG you've already built, extended; and **Career HQ** for job searching and your portfolio, which is new. Both use free tools only, and Claude works in each through its own connector. Career HQ comes first (from Mon 14 Dec) because applications start in February; My Odyssey's upgrades follow over Christmas.

**What your GitHub changed:**

- Fitness-Lifestyle-RPG is already a working Life RPG on Cloudflare: XP, levels, weekly missions, quests, campaigns, certifications, a body map, Hangar and rewards. The personal side builds on it instead of starting again.
- deribit-options-data has collected daily options snapshots since 9 Dec, and quant-project-template is ready for the five projects, so Career HQ watches them rather than rebuilding them.
- The portfolio's only project page, "Personal fitness analytics", is still a draft; finishing it is a Work task.
- The RPG repo is public, although its own DEPLOY.md says to keep it private. Make it private tomorrow.

**Free only:** Hevy's API, MacroFactor, Health Auto Export, Spotify's developer mode, Cloudflare R2, Workers Paid, a custom domain and a native app are all out. Each has a free replacement in Data sources. The one paid item is your Strava and Runna subscription, which you keep by choice, so Strava stays as a Life connector.

**The stack (my calls; change them in Decisions):**

- My Odyssey keeps its stack (Python sync in GitHub Actions, Cloudflare Pages, KV, Access) and gains a D1 database and a small MCP Worker for Claude.
- Career HQ is a new installable web app: one Cloudflare Worker with its own D1 database and MCP endpoint, written in TypeScript.
- Both sit behind Cloudflare Access with your email, as My Odyssey already does; Claude and scripts use Access service tokens.

**Tomorrow (Fri 11 Dec), about 45 minutes:**

1. Mark the decisions and answer the questions at the end of this doc.
2. Make Fitness-Lifestyle-RPG private.
3. Create the career-hq repo, save the attached Phase W1 plan in it, and paste Prompt 0 into Claude Code.

## What you've built, and where it lands

Thirteen pieces already exist across Claude, your Mac and GitHub, and each now belongs to one side. Work means anything that exists to get or do a job; Life is everything else.

| What you built | Side | What it does today | Where it lives | What it becomes |
| --- | --- | --- | --- | --- |
| My Odyssey ([Fitness-Lifestyle-RPG](https://github.com/jamie-milne-98/Fitness-Lifestyle-RPG)) | Life | Training report and Life RPG: COROS (unofficial), Strava, Hevy via Strava and MacroFactor exports, with XP, levels, missions, quests, campaigns, certifications, rewards, Hangar and a body map; rebuilt every 3 hours by GitHub Actions | GitHub (public) and the fitness-report Pages project behind Access | The Life app, extended with a D1 database, an MCP Worker, sleep, your own food log, listening, habits, Screen Time, singing and football; MacroFactor removed, Strava kept |
| Daily listening plan (04:39) | Life | Calendar gaps and the COROS workout become playlists and a podcast queue | Claude scheduled task | Also writes the day's plan into My Odyssey |
| Weekly music refresh (Sun 18:23) | Life | Weekly focus and a discovery playlist | Claude scheduled task | Reads your thumbs from My Odyssey |
| File Janitor | Life | Tidies Downloads, Desktop and Documents; weekly macOS nudge | \~/file-janitor | Its nudge goes to My Odyssey's inbox |
| Job Scan (Agentic Job Analysis) | Work | LinkedIn alerts become scored jobs, tailored CVs and recruiter screens; about 200 rows in tracker.csv | Documents/Career/Job Searching | Stays on the Mac and pushes to Career HQ |
| Quant Portfolio & Job Plan | Work | 5 projects to early May, applications from February, weekly cadence, Sunday checkpoints | Claude doc | Seeds Career HQ's projects, targets and checkpoints |
| [quant-project-template](https://github.com/jamie-milne-98/quant-project-template) | Work | Python layout, look-ahead tests, CI with ruff and pytest, a results table | GitHub (public) | Every project repo starts from it; Career HQ shows each one's CI |
| [deribit-options-data](https://github.com/jamie-milne-98/deribit-options-data) | Work | BTC and ETH option snapshots every day at 08:17 UTC since 9 Dec | GitHub (public) | Career HQ flags a missed day, because history can't be backfilled |
| [Portfolio](https://github.com/jamie-milne-98/Portfolio) | Work | Quarto site on the jmilne-portfolio Worker; one draft project page | GitHub (public) and Cloudflare | Career HQ tracks which pages are draft or live |
| Derivatives Pricing Course | Work | 7 gated lessons; progress kept in one browser | Documents/Career/Quantitative Finance | Served by Career HQ at /learn, with progress saved |
| Insights Team | Work | Multi-agent data science pipeline with a TODO list | Documents/Coding/Data Science | A tracked portfolio project |
| Cover letters (3) and Claude Skill Repos Review | Work | Application docs and a skills review | Claude artifacts | Linked from job cards |
| Connectors | Both | COROS, Hevy, Spotify and Google Calendar (Life); Gmail (Work); Strava (Life, on your subscription); Composio and Socialync (dropped) | Claude | Each side's tasks get only that side's connectors |

The RPG's Hangar page lists your devices: a 13-inch MacBook Pro 2020 (Intel, last macOS Sequoia) and an iPhone 15. Older projects (Betting Tracker, meal-planner, Warzone, the Tkinter apps and the 2025 Demonstration repo) stay out, and I didn't open your Personal folders.

## Why, goals and limits

The next six months are dense: five quant projects by early May, applications from February, a sub-1:20 10-mile goal, FRM revision, rehearsals and a full-time job at UBS. Today the pieces are scattered across scheduled tasks, a localhost dashboard, one browser's storage, a doc and the RPG. Two apps put them in order: My Odyssey answers "how is my life going?", and Career HQ answers "am I on track for a quant job?"

### Goals

1. Each app's home screen answers "what do I do now?" in under 10 seconds: Odyssey's Command Deck for life, Career HQ's Today for work.
2. Logging anything takes under 5 seconds in the app it belongs to: one tap, a Shortcut, or a sentence to Claude.
3. Everything you've built feeds the right app automatically; you type only what no source knows (mood, food, a Screen Time screenshot).
4. Each side gets its own Sunday review, generated from real data and done in under 15 minutes.
5. Each tracks its own targets. Work: 5 tailored applications a week from February and the plan's checkpoints. Life: the 10-mile goal, FRM revision hours and a TikTok cap.

### Not in v1

- Replacing the COROS, Hevy or Spotify apps; the two apps read from them.
- An App Store app, other users, or anything paid.
- Bank connections.

### Failure even if it works

- Personal and work bleed into each other: a job shows up in the RPG, or your sleep shows up in Career HQ.
- Anything starts costing money.
- It becomes a chore: if a normal day needs more than 2 minutes of logging, cut features.
- It nags: no more than 3 notifications a day across both apps, none after 22:00.
- It leaks: no endpoint without Access, and no UBS work data in either app.
- It breaks a provider's terms.

## Approaches and architecture

Build two separate apps on Cloudflare's free plan, one per side of your life, each with its own data, sign-in and Claude connector. Both are installable web apps, so they run on your iPhone and in the Mac Dock with no App Store, no fees and nothing to compile on the Intel Mac.

| Approach | How separate | Effort | Verdict |
| --- | --- | --- | --- |
| A. Two apps: extend My Odyssey for Life, build Career HQ for Work | Separate repos, databases, Access applications, connectors and scheduled tasks | Medium: Odyssey exists, Career HQ is new | Recommended |
| B. One app with Life and Work spaces | One database and one login; separate only by convention | Lower | One bug, or one wrongly attached task, mixes the two |
| C. Add job search to My Odyssey | None | Lowest | The opposite of what you asked for |

### Separation rules

1. Two repos, two Cloudflare projects, two D1 databases, two Access applications, two Claude connectors.
2. No data moves between the apps: no shared tables and no calls from one to the other.
3. A scheduled task attaches one side's connectors only; only a chat you start yourself can see both. The one connector both sides use is Google Calendar, for the shared day plan below.
4. Work is anything that exists to get or do a job: applications, CVs, networking, interview prep, the quant projects, the portfolio site, the Deribit data and the derivatives course. Life is everything else. Certifications are the one overlap: revision and XP stay in the RPG, while Career HQ keeps each certification's status and date for your CV. You update each side yourself, or Claude does both in a chat you start.
5. The portfolio write-up of the RPG uses its demo data (backend/demo.py), never your real data.

### The shared day plan: the one planned overlap

Both apps organise your tasks in your Google Calendar. The calendar is the only thing they share: each reads it for free time, writes only its own events, and copies nothing into the other's database.

**Your fixed frame:**

- Work 08:00 to 16:00, Monday to Friday, in Stevenage. You live in Hitchin, and the planner assumes 30 minutes each way until Places has measured your real commute.
- Office days: leave at 07:30, arrive 08:00; leave at 16:00, home by 16:30.
- Working from home: no commute at all. You mark these days by setting the Work event's location to Home, or with an all-day event called WFH.
- Exercise is in Stevenage by default, because the facilities are better, so it moves the travel around it.
- Wake at 05:00, shutdown at 21:15, and nothing planned or notified between 21:30 and 05:30.

**How a weekday changes:**

| Day | Morning | Evening | Free for tasks from |
| --- | --- | --- | --- |
| Office, no exercise | Leave 07:30, arrive 08:00 | Leave 16:00, home 16:30 | 16:30 |
| Office, exercise before work | Leave 05:45; session in Stevenage 06:15 to 07:15; shower and walk to work by 08:00 | Leave 16:00, home 16:30 | 16:30 |
| Office, exercise after work | Leave 07:30, arrive 08:00 | Session in Stevenage 16:15 to 17:30; leave 17:45, home 18:15 | 18:15 |
| Home, no exercise | No travel | No travel | 16:00 |
| Home, gym in Stevenage | No travel | Leave 16:00; session 16:30 to 17:45; home 18:15 | 18:15 |
| Home, run | Run from home before 08:00 | No travel | 16:00 |

Session lengths come from tomorrow's Runna or COROS workout, so a long session moves the times. Runs go in the morning by default, to match your aim of exercising each morning; a gym session on the same day goes after work.

**Who plans what, in order:**

1. **20:47, Life (My Odyssey's evening sync):** reads tomorrow's calendar and workout, then writes the commute, training and shutdown blocks in the Odyssey colour.
2. **21:37, Work (Career HQ's evening task):** reads what's now busy, then fills the free evening slots with Career blocks (applications, networking, project work, the course) in the Career colour, sized by your plan's weekly cadence. Weekends get the plan's longer project blocks.

**Rules both follow:**

- Events you create yourself, and the Work event, never move.
- Each app tags its events (#odyssey or #career-hq in the description) and only creates, changes or deletes events with its own tag. Re-running a plan replaces that app's own events for the day, so nothing is duplicated.
- Career blocks never take the time before 08:00 or after 20:45, and never overlap training or travel.
- Each side's tasks still attach only their own app's connector, plus Google Calendar.

The Life planner arrives in L1, part 2 and the Work planner in W2. Once Places is live in L2, your measured commute and session times replace the defaults.

### What a web app gives up, and the free workaround

- No background sync on iOS: GitHub Actions (Odyssey) and a Worker cron (Career HQ) do the syncing ([iOS PWA notes](https://firt.dev/notes/pwa-ios/)).
- Push only from the Home Screen: that's how you'll use both, and iOS 26 opens Home Screen sites as web apps by default ([timeline](https://www.mobiloud.com/blog/progressive-web-apps-ios)).
- No HealthKit: a free iOS Shortcut posts sleep and steps from Apple Health to Odyssey.
- No Screen Time API: native apps can't export it either ([Apple forums](https://developer.apple.com/forums/thread/817516)), so Claude reads a weekly screenshot.
- No widgets: the free Scriptable app can show one from a small JSON endpoint.

### How each app is built

**My Odyssey (Life).** GitHub Actions syncs COROS every 3 hours, runs the RPG and deploys to Cloudflare Pages behind Access, as today. New: a D1 database `odyssey-db` for food, sleep, habits, reviews, listening, Screen Time, singing and gym sets, which the Python build reads so charts and XP include them. New: a small Worker `odyssey-mcp`, a stateless MCP endpoint built with `createMcpHandler` ([docs](https://developers.cloudflare.com/agents/model-context-protocol/apis/handler-api/)), bound to the same D1 database and KV.

**Career HQ (Work).** One Worker `career-hq` serves the app, `/api`, `/ingest` (Job Scan and course progress) and `/mcp`, with its own D1 database `career-db`. One cron every 30 minutes asks the GitHub API about your project repos, CI runs, the Deribit snapshots and portfolio drafts. Access protects its workers.dev address in one click ([changelog](https://developers.cloudflare.com/changelog/post/2025-10-03-one-click-access-for-workers/)).

Free-plan fit: 1 of the 5 cron triggers per account, 2 of the 10 free D1 databases, and far below 100,000 requests a day ([limits](https://developers.cloudflare.com/workers/platform/limits/)).

*Diagram: Two apps, two databases, two connectors; nothing crosses the line (Two apps, separated · My Odyssey (Life) and Career HQ (Work))*

The dashed line is the rule: no data crosses it. Claude reaches each side only through that side's connector, and the scheduled tasks are split the same way.

## Daily and weekly loops

A normal day costs you about 2 minutes of input across both apps; GitHub Actions, the Worker cron and Claude do the rest. The two sides run on separate clocks and never hand data to each other.

| When | Side | Where | What happens | Who |
| --- | --- | --- | --- | --- |
| 04:39 daily | Life | Claude | Listening plan built as now, then written to My Odyssey | Claude |
| 08:00 daily | Life | iPhone Shortcut | Posts last night's sleep and yesterday's steps from Apple Health to Odyssey | Automatic |
| Wake-up | Life | My Odyssey | Command Deck: today's session and pace, playlists, podcasts, habits, readiness, XP | You, 10 s |
| Morning or lunch | Work | Career HQ | Today: top 3 actions, applications this week, follow-ups due, checkpoint countdown | You, 10 s |
| Every 3 h | Life | GitHub Actions | COROS sync, XP ledger, rebuild and deploy | Automatic |
| Every 30 min | Work | Worker cron | GitHub checks: project commits and CI, the Deribit snapshot, portfolio drafts | Automatic |
| Any time | Both | The app it belongs to | Quick log: FRM revision in Odyssey, a networking message in Career HQ | You, 5 s |
| 20:47 daily | Life | Claude (new task) | Evening sync: COROS sleep, HRV, load and tomorrow's workout; today's Hevy sets; tomorrow's Life plan written to your calendar | Claude |
| 21:37 daily | Work | Claude (new task) | Gmail sync: recruiter replies and interview invites become job stages; Career blocks added to tomorrow's free slots | Claude |
| 21:15 daily | Life | My Odyssey | 2-minute shutdown: mood, energy, wins, habits | You |
| Weekly, after a scan | Work | Mac | Job Scan runs as now, then pushes jobs and statuses to Career HQ | You start it |
| Sun 18:23 | Life | Claude | Weekly music refresh reads your thumbs from Odyssey | Claude |
| Sun 18:47 | Life | Claude (new task), then you | Life review with Screen Time, training and XP | You + Claude, 10 min |
| Sun 19:13 | Work | Claude (new task), then you | Work review in your plan's 30-minute checkpoint slot | You + Claude, 15 min |
| 1st of the month | Each | Claude | Two separate monthly retros, one per app | Claude |

## Modules

Each app has its own home screen and modules. My Odyssey keeps the pages you've built (Command Deck, Training, Recovery, Nutrition, Certifications, Rewards, Hangar) and gains new ones; Career HQ is new.

### My Odyssey (Life)

The Command Deck gains a Today strip above the RPG panels. A sketch with example values:

```text
Fri 11 Dec · Level 7 · 4-day streak          6°C at 07:00
----------------------------------------------------------
RUN      Tempo 8 km @ 4:50/km               ~48 min
         Playlist: Run 50 min - Fri 11 Dec     [+] [-]
PODS     2 queued for the 07:40 commute        [+] [-]
SLEEP    7h12    HRV 62    Readiness 74
HABITS   [x] FRM 15 min   [ ] Singing   [ ] Shutdown
MISSION  Run 20 km this week: 12.4 / 20
[ + Log ]                                  [ Shutdown ]
```

- **Food log:** replaces MacroFactor completely, for free: scan a barcode, search foods, log by grams or servings, build recipes, see calories and macros against your targets, and get recipe suggestions that never use anything on your avoid list. Your MacroFactor history is imported once. Details in Phase L1, part 1.
- **Sleep:** the tile, chart and readiness component return, fed by the free Shortcut.
- **Gym:** Hevy workouts keep arriving through Strava, as today, with the Hevy connector and a CSV export as fallbacks; Strava also supplies runs, walks and gear, so e1RM, muscle volume, the body map and shoe distance keep working.
- **Listening:** today's plan with thumbs, the weekly focus and new artists you liked.
- **Attention:** weekly Screen Time per device and app, against a TikTok cap.
- **Singing:** rehearsals from your calendar, current pieces, practice minutes.
- **Football:** Arsenal fixtures and results from football-data.org.
- **Habits and shutdown:** up to 5 habits, mood, energy and wins.
- **Life weekly review:** drafted by Claude on Sunday.
- **XP:** new capped sources for the sleep target, shutdown, singing and screen time under the cap, in the style of revision XP.
- **Places:** GPS from the free Overland app becomes visits, trips and a weekly time budget (home, gym, commute, outdoors, social), with insights on where your time goes and what to change. Details in Phase L2, part 1.

Certifications stay where you built them: FRM Part I and the Claude Certified Developer exam replace the example quests, and revision is logged in Odyssey.

### Career HQ (Work)

Today answers "what moves the job search forward now?" A sketch with example values:

```text
Fri 11 Dec                    Checkpoint Sun 3 Jan (23 days)
------------------------------------------------------------
TOP 3    [ ] Vol project: HAR baseline (2 h)
         [ ] 1 tailored application (3 Should Apply)
         [ ] Course lesson 7 (15 min)
WEEK     Networking 1/2 · Recruiter 0/1 · Applications from Feb
PROJECT  Volatility forecasting · week 1 of 4 · CI passing
DATA     Deribit snapshot today: yes
JOBS     1 follow-up due
[ + Log ]
```

- **Pipeline:** Should Apply, Applied, Interview, Offer, Rejected, from Job Scan and Gmail, with follow-up dates.
- **Cadence:** this week against your plan's 5 applications, 2 networking messages, 1 recruiter conversation and interview practice most days.
- **Projects:** the 5 quant projects plus project 0's write-up, each a repo made from quant-project-template, showing weeks, stage, last commit, CI and a shipped checklist; one in progress at a time.
- **Checkpoints:** Sun 3 Jan, 31 Jan, 28 Feb, 28 Mar, 25 Apr and 27 Jun 2027, each with its criteria.
- **Portfolio:** which pages are draft or live on jmilne-portfolio, and which shipped projects still lack one.
- **Data jobs:** whether today's Deribit snapshot landed.
- **Interview prep:** the Derivatives Pricing Course at /learn with progress, interview-practice minutes and a STAR story bank.
- **Documents:** links to the tailored CV and cover letter for each job.
- **Work weekly review:** drafted by Claude on Sunday.

Both apps share keyboard shortcuts on the Mac (`n` new log, `/` search, `j` and `k` to move) and one visual style, so switching between them costs nothing.

## Data model and sync rules

Each app has its own D1 database, and no table exists in both. My Odyssey also keeps its KV store (XP ledger, player data, soreness) and the SQLite file its build creates on every run.

### odyssey-db (Life)

| Table | Holds | Filled by |
| --- | --- | --- |
| food\_items | Foods per 100 g and per serving (barcode, name, brand, kcal, protein, carbs, fat, fibre, ingredient text): an Open Food Facts cache plus foods you add from a label | Food search, you |
| recipes, recipe\_items | Your recipes: ingredients in grams, servings, method and tags; per-serving totals come from the ingredients | You |
| food\_logs | Each item eaten: time, grams, meal label, a nutrition snapshot | You |
| food\_targets | Daily kcal, protein, carbs and fat, with an optional training-day version | You |
| food\_avoid | Foods and ingredients you won't touch, each with a reason: allergy, dislike or cutting down | You |
| sleep | Asleep minutes and in-bed times per night | iOS Shortcut |
| gym\_sessions, gym\_sets | Hevy workouts and sets | Evening sync; Hevy CSV fallback |
| daily\_metrics | HRV, resting HR, training load, steps, mood, energy | Evening sync, Shortcut, shutdown |
| planned\_sessions | Tomorrow's COROS workout | Evening sync |
| listening\_plans, listening\_feedback | The day's playlists and podcasts; your thumbs | 04:39 task, you |
| habits, habit\_logs | Up to 5 habits and daily ticks | You |
| reviews | Daily shutdowns, weekly and monthly Life reviews | You, Claude |
| screen\_time | Weekly minutes per device and app | Claude, from screenshots |
| singing\_sessions | Piece, minutes, notes | You |
| entries | Anything else logged | You, Claude, Shortcuts |
| sync\_runs | Every sync and task run | Every job |
| location\_points | Raw GPS points (time, position, accuracy, speed, motion, battery), kept 90 days | Overland |
| places, visits, trips | Named places with a category; each stay (arrive, leave, place); each journey (start, end, distance, mode, minutes) | Python build; you name places |

The Python build reads odyssey-db through D1's REST API, so charts, readiness and XP include the new data; its Cloudflare token needs D1 read access added.

### career-db (Work)

| Table | Holds | Filled by |
| --- | --- | --- |
| jobs, job\_events | Job Scan's tracker plus every stage change, applied and interview dates, channel, follow-up date | Job Scan push, Gmail sync, you |
| entries | Networking messages, recruiter calls, interview practice, project minutes, notes | You, Claude |
| projects, milestones | The 5 projects plus project 0; the 6 checkpoints | Seeded from your plan |
| repo\_status | Last commit, CI result and open TODOs per repo | GitHub cron |
| data\_jobs | Deribit: last snapshot date and missed days | GitHub cron |
| portfolio\_pages | Each page and whether it is draft or live | GitHub cron |
| weekly\_targets | Cadence targets per week | Seeded |
| course\_progress | Lesson status, attempts and time | /learn |
| reviews | Weekly and monthly Work reviews | You, Claude |
| sync\_runs | Every sync and task run | Every job |

### Sync rules (both apps)

1. **Idempotent everywhere:** imports upsert on their source id, and app writes carry an idempotency key.
2. **London days:** a "day" is a calendar day in Europe/London, so a 23:30 entry lands on the right day across the clock changes.
3. **Batched writes:** stay inside the free plans, which allow 100,000 D1 rows written a day and 1,000 KV writes a day ([KV limits](https://developers.cloudflare.com/kv/platform/limits/)); Odyssey's XP ledger stays at one write per build.
4. **Offline first:** each app queues writes on the phone and replays them when the connection returns.
5. **Every sync reports:** each run writes to sync\_runs, and a source turns red after two missed runs.
6. **Raw kept in D1:** each import's raw payload is kept for 30 days, so a parser bug can be fixed and replayed without R2.

## The AI layer: two connectors, split tasks

Claude is the brain of both apps on your existing Claude plan, with no API key and no extra cost. Each app exposes its own MCP server, added to Claude as a separate custom connector; once added on the web or desktop, it also works in the iPhone app ([connectors FAQ](https://claude.com/docs/connectors/faq)). Claude calls them from Anthropic's servers, so each connector sends its app's Access service token in request headers ([custom connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)).

### My Odyssey tools (Life connector)

| Tool | What it does | Main caller |
| --- | --- | --- |
| get\_today(day?) | Command Deck data: session, readiness, habits, XP and mission progress | Chats, Life tasks |
| get\_week(week\_start?) | Training, sleep, food, habits, Screen Time and XP for the week | Life review |
| log(kind, value?, unit?, text?, ts?) | Adds an entry: revision minutes, singing practice, a note | Chats |
| log\_metric(day, metric, value, unit?) | HRV, resting HR, load, mood | Evening sync |
| log\_sleep(night, asleep\_min, in\_bed\_start?, in\_bed\_end?) | One night's sleep; the Shortcut uses /ingest instead | Chats |
| log\_gym\_session(session, sets) | A Hevy workout with its sets | Evening sync |
| set\_planned\_session(day, session) | Tomorrow's COROS workout | Evening sync |
| set\_listening\_plan(day, plan) | The day's playlists and podcasts | 04:39 task |
| log\_screen\_time(week\_start, device, rows) | Weekly minutes per app | Chats with screenshots |
| add\_review(kind, day, fields) | Daily, weekly or monthly Life review | Life review |
| search(query, from?, to?) | Finds Life entries | Chats |
| search\_foods(query?, barcode?) | Your foods first, then Open Food Facts through the cache (added in L2) | Chats |
| log\_food(day, meal, food\_id or recipe\_id, grams or servings) | Logs a food or a recipe serving (added in L2) | Chats |
| get\_food\_day(day?) | The day's meals and totals against targets (added in L2) | Chats, Life review |
| suggest\_recipes(day?, meal?) | What's left of today's targets, the avoid list, and your saved recipes that fit, best first (added in L2) | Chats |
| save\_recipe(recipe) | Saves a recipe Claude suggested and you liked; refuses any recipe with an avoided ingredient (added in L2) | Chats |
| get\_places(week\_start?) | The week's time budget by place category, visits, trips and commute times, against the week before (added in L2) | Chats, Life review |
| name\_place(visit\_id or lat/lon, name, category) | Names an unknown place, and every past and future visit there (added in L2) | Chats |

### Career HQ tools (Work connector)

| Tool | What it does | Main caller |
| --- | --- | --- |
| get\_today(day?) | Top 3, cadence, follow-ups, current project, next checkpoint | Chats, Work tasks |
| get\_week(week\_start?) | Applications, networking, recruiter calls, project minutes, CI and data jobs for the week | Work review |
| log(kind, value?, text?, ts?) | Networking message, recruiter call, interview practice, project minutes | Chats |
| upsert\_jobs(rows), set\_job\_status(job\_id, status) | Pipeline updates, each logging a job event | Gmail sync, chats |
| get\_projects() | The projects with stage, CI and write-up checklist | Chats, Work review |
| add\_review(kind, day, fields) | Weekly or monthly Work review | Work review |
| search(query, from?, to?) | Finds Work entries and jobs | Chats |

Guardrails for both: no delete tools; every write is tagged `source = claude` and shows in that app's log; neither app's service token opens the other app.

### Scheduled tasks

| Task | Side | Schedule (London) | Connectors attached | What changes |
| --- | --- | --- | --- | --- |
| Daily listening plan | Life | 04:39 daily, exists | Google Calendar, COROS, Spotify, My Odyssey | New last step: set\_listening\_plan. Reads thumbs and the weekly focus from Odyssey |
| Weekly music refresh | Life | Sun 18:23, exists | Spotify, My Odyssey | Writes the weekly focus to Odyssey instead of the memory note |
| Evening sync | Life | 20:47 daily, new | COROS, Strava, Hevy, Google Calendar, My Odyssey | Sleep, HRV, load, tomorrow's workout and today's Hevy sets; then writes tomorrow's Life plan to your calendar |
| Life review | Life | Sun 18:47, new | My Odyssey | Weekly Life review and XP summary; pushes 5 lines to your phone |
| Gmail sync | Work | 21:37 daily, new | Gmail, Google Calendar, Career HQ | Recruiter replies, interview invites and rejections become job stages; then Career blocks fill tomorrow's free slots |
| Work review | Work | Sun 19:13, new | Career HQ | Weekly Work review against cadence and checkpoints; pushes 5 lines |
| Monthly retros | Each | 1st of the month, 08:41 (Life) and 08:59 (Work), new | One app's connector each | Trends, unused metrics, backup check |

Both existing tasks carry all twelve of your connectors today, including Socialync and Composio; each should get only the list above.

### Things you'll say to Claude

- "Log 40 minutes of FRM revision." (My Odyssey)
- "Here are this week's Screen Time screenshots." (My Odyssey)
- "How did my sleep affect my tempo runs this month?" (My Odyssey)
- "Move the Hastings Direct job to Interview." (Career HQ)
- "What's left before the 3 January checkpoint?" (Career HQ)

A chat sees only the connectors you switch on in it, so switch on both only when you mean to.

### Why Strava stays, and Hevy still gives the sets

You're keeping your Strava and Runna subscription, so Strava stays in My Odyssey: the existing Strava sync keeps running in the build, and the Strava connector joins the evening sync for Runna plan workouts, best efforts and gear. Strava's own MCP is for subscribers ([Strava MCP help](https://support.strava.com/hc/en-us/articles/46190267796237)) and Standard-tier API access needs a subscription too ([TechRepublic](https://www.techrepublic.com/article/news-strava-api-scraping-crackdown/)); your subscription covers both. Gym sets keep coming from Hevy through Strava, as today; the fallback is Hevy's official Claude connector, which works with free Hevy accounts ([Hevy](https://hevyapp.com/?p=18000)); Hevy's own API, which needs Pro, is not used. Runs that reach Odyssey from both COROS and Strava are merged by start time, so nothing counts twice.

## Data sources (all free)

Nineteen sources feed the two apps: 7 are already connected, 4 are ready to use, 6 need a few minutes from you, and 2 are optional. Only Strava needs a subscription, the Strava and Runna one you already pay for; Claude runs on the plan you already have. Change the Status column as you go.

| # | Source | Side | What it gives | What you do | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | COROS Training Hub (unofficial, in Odyssey today) | Life | Runs, training load, HRV, resting HR | Nothing; it's free, but unofficial and can break | Connected |
| 2 | COROS connector (Claude) | Life | Sleep, HRV, load, tomorrow's Runna workout | Nothing | Connected |
| 3 | Hevy connector (Claude) | Life | Gym sessions and sets | Nothing. Fallback: Hevy's free Export Workouts in Settings, Export & Import Data ([Hevy help](https://help.hevyapp.com/hc/en-us/articles/38001424401943)) | Connected |
| 4 | Apple Health, via an iOS Shortcut | Life | Sleep (COROS writes it to Health), steps, weight | Build the Shortcut in Phase L1: Find Health Samples, then Get Contents of URL with the service-token headers | You: set up |
| 5 | Open Food Facts | Life | Food search and nutrition per 100 g | Nothing | Ready to use |
| 6 | Spotify connector (Claude) | Life | Playlists and the podcast queue | Nothing; your tasks already use it | Connected |
| 7 | Google Calendar, private iCal address | Life | Personal events, rehearsals, free gaps | Copy your calendar's secret address in iCal format | You: set up |
| 8 | football-data.org | Life | Arsenal fixtures and results | Register for the free key | You: set up |
| 9 | Open-Meteo | Life | Weather at run time | Tell me your usual run area | You: set up |
| 10 | Screen Time screenshots | Life | Weekly minutes per app | Each Sunday, screenshot the Week view on iPhone and Mac and send it to Claude | You: set up |
| 11 | Job Scan | Work | Jobs, scores, statuses, screen results | Say yes to a `push` command in jobtool.py | Ready to use |
| 12 | Gmail connector (Claude) | Work | Recruiter replies, invites, rejections | Nothing | Connected |
| 13 | GitHub REST API | Work | Commits, CI runs, Deribit files and portfolio drafts | Create a fine-grained, read-only token for your repos | You: set up |
| 14 | Quant Portfolio & Job Plan | Work | Projects, cadence, checkpoints | Confirm it's current | Ready to use |
| 15 | Derivatives Pricing Course | Work | Lessons and progress | Say yes to serving it at /learn | Ready to use |
| 16 | deribit-options-data | Work | Daily snapshots, already running in GitHub Actions | Nothing | Connected |
| 17 | A Career colour on your main Google calendar | Work | Project and application blocks in one colour, which only Work tasks read | Create it and copy its secret iCal address | Optional |
| 18 | TfL Unified API | Life | Line status for your commute | Tell me your usual commute | Optional |
| 19 | Strava connector (Claude) and Strava sync | Life | Runs, walks, Runna plan workouts, best efforts and gear | Nothing; covered by your Strava and Runna subscription | Connected |
| 20 | Overland GPS Tracker (iPhone, free, open source) | Life | Your location in the background, posted to Odyssey in batches | Install it now and save to iCloud Drive; point it at Odyssey in L2 | You: set up |

### Excluded because they cost money

| Dropped | Why | Free replacement |
| --- | --- | --- |
| Hevy API (Hevy Pro) | The API needs Pro | Hevy's official Claude connector, which works on free Hevy |
| MacroFactor | Paid app | Your own food log with Open Food Facts |
| Health Auto Export | Automations need a paid tier ([App Store](https://apps.apple.com/gb/app/health-export-health-data-csv-export-tool/id1115567069)) | A free iOS Shortcut |
| Spotify developer mode | Needs Premium since February 2026 | Claude's Spotify connector |
| Cloudflare R2 | Needs an R2 subscription ([R2 docs](https://developers.cloudflare.com/r2/get-started/)) | D1 and KV; screenshots aren't stored, only their numbers |
| Cloudflare Workers Paid | $5 a month | Stay inside the free limits |
| Custom domain | Yearly fee | Free workers.dev and pages.dev addresses |
| Apple Developer Program | $99 a year | Installable web apps |

## 100 things you could do better

Each item comes from something I found in your projects, GitHub, plan or tasks, and each sits on one side; all of them are free. Start with these ten: 2, 9, 16, 23, 31, 39, 40, 42, 77 and 82.

### Work: job search and Job Scan

- [ ] 1\. Try publishing Job Scan's Google app "In production" for your own account: Google's 7-day refresh-token expiry applies to apps in Testing, which forces a re-approval almost every weekly scan.
- [ ] 2\. Add `applied_at` and `interview_at` dates to every job, so 5 tailored applications a week is counted, not estimated.
- [ ] 3\. Log networking messages (target 2 a week) and recruiter conversations (1 a week); nothing records them today.
- [ ] 4\. Record each job's channel (LinkedIn alert, recruiter, referral, direct) to learn which one leads to interviews.
- [ ] 5\. Set a follow-up date 7 to 10 days after applying and show overdue follow-ups on Career HQ's Today.
- [ ] 6\. Capture the rejection stage and any feedback, so patterns show after 10 or more outcomes.
- [ ] 7\. Once 20 applications have outcomes, recalibrate the 70-point threshold by comparing score with interview rate.
- [ ] 8\. Record why you skip a Should Apply job (salary, location, seniority) and feed the reasons back into profile.md.
- [ ] 9\. Keep permanent application history in Career HQ; Job Scan's 7-day prune removes jobs, and weekly counts would vanish with them.
- [ ] 10\. Schedule the weekly scan with launchd instead of remembering to double-click Job Scan.
- [ ] 11\. De-duplicate reposts of the same role across agencies (company plus a fuzzy title match).
- [ ] 12\. Finish Job Scan's "make it a public GitHub repo" TODO with a scrubbed demo dataset; it shows agentic workflows and evaluation.
- [ ] 13\. Build a 20-job hand-labelled eval set for the scorer, as Insights Team plans for its brains.
- [ ] 14\. Track days from Should Apply to Applied; good matches go stale quickly.
- [ ] 15\. Turn your CV-gap answers into a STAR story bank, tagged by skill, for interview prep.

### Work: portfolio and quant projects

- [ ] 16\. Put the six Sunday checkpoints on Career HQ's Today as countdowns; the first is Sun 3 Jan 2027.
- [ ] 17\. Enforce your one-project-at-a-time rule: the next project unlocks only when the current write-up is marked shipped.
- [ ] 18\. Start every quant project from quant-project-template ("Use this template"), so CI, the look-ahead tests and the results table come built in.
- [ ] 19\. Treat the template's executive summary and key-results table as the definition of shipped: no project is done while they hold placeholders.
- [ ] 20\. Finish the portfolio's "Personal fitness analytics" page, still a draft with TODOs for the question, result, method and repo link; point its code link at a scrubbed public copy, since the real repo goes private.
- [ ] 21\. Build that page's charts from My Odyssey's demo data (backend/demo.py), never your real data: the portfolio is public, Odyssey is private.
- [ ] 22\. Update that page's Data section once Odyssey drops MacroFactor, so the write-up matches the app.
- [ ] 23\. Have Career HQ flag a missing Deribit snapshot within a day; your README notes history can't be backfilled from the free API.
- [ ] 24\. Record a 2-minute video walkthrough of each finished project for recruiters.
- [ ] 25\. Make the Binance data reproducible: pinned downloads, checksums, and Parquet in the template's data/raw layout.
- [ ] 26\. Decide quant analyst versus data scientist by a set date, using interview rates by role type as evidence.
- [ ] 27\. In Insights Team, do TODO item 1 (the eval set) first; your own notes say items 2 and 7 depend on it.
- [ ] 28\. Publish one portfolio page per shipped project; the Portfolio README already has the copy-a-folder steps.
- [ ] 29\. Measure research time as logged project minutes and commits, not planned blocks.
- [ ] 30\. Update slipped dates in the plan during the monthly Work retro instead of letting them drift.

### Work: Derivatives Pricing Course

- [ ] 31\. Sync course progress to Career HQ; today it lives only in one browser's storage (dpc-progress-v1) and is lost if that site data is cleared.
- [ ] 32\. Serve the course from Career HQ at /learn so 15-minute lessons work on the phone.
- [ ] 33\. Record time spent and attempts per question to see which topics need another pass.
- [ ] 34\. Build the Phase 2 lessons before the options project starts (weeks 16 to 18).
- [ ] 35\. Run lesson 6's QuantLib code on your Mac and save the outputs, since the cloud build couldn't run it.
- [ ] 36\. Make build.py write the Desktop copy itself; NOTES says it must be re-copied after every rebuild.
- [ ] 37\. Mix two review questions from earlier lessons into each new lesson.
- [ ] 38\. After each lesson, do a 5-minute "explain it out loud" session with Claude as the interviewer, and log it.

### Life: My Odyssey and the Life RPG

- [ ] 39\. Make Fitness-Lifestyle-RPG private again: DEPLOY.md says to keep it private, but it's public, so its Actions logs and your Pages address are visible. GitHub Free's monthly Actions allowance for private repos covers the 3-hourly build; keep the Actions budget at $0 so it stops rather than charges.
- [ ] 40\. Keep Strava on your subscription, but take gym sets from the Hevy connector, and merge runs from COROS and Strava by start time so none is counted twice.
- [ ] 41\. Replace MacroFactor with your own food log (your TODO, section 1) using Open Food Facts, and import your MacroFactor history once so charts stay continuous.
- [ ] 42\. Bring sleep back through a free iOS Shortcut that reads Apple Health, where COROS writes sleep (your TODO, section 2).
- [ ] 43\. Swap the example certifications (AWS, AZ-900, Security+) for FRM Part I and the Claude Certified Developer exam.
- [ ] 44\. Log FRM revision against roughly 50 hours by late March, and set an exam campaign once the date is booked.
- [ ] 45\. Add a dated reminder to register for FRM before the early window closes on 30 Apr, after checking GARP's current dates.
- [ ] 46\. Set a new date for the Claude Certified Developer exam (the 11 Dec target can move) and plan it as an exam campaign.
- [ ] 47\. Add the revision start/stop timer from your TODO, so revision is logged from the phone in one tap.
- [ ] 48\. Fill the Rewards wish list; the milestone track only ever shows items you add.
- [ ] 49\. Run the RPG's tests in GitHub Actions on every push (your TODO, section 5).
- [ ] 50\. Put a calendar reminder on GH\_DISPATCH\_TOKEN, which expires a year after you made it.
- [ ] 51\. Keep the gamify two-way sync off: coding sessions are mostly portfolio work, and XP from them would mix work into Life.
- [ ] 52\. Award XP for the new Life habits (sleep target, shutdown done, singing practice, screen time under the cap), capped in the same style as revision.

### Life: running and gym

- [ ] 53\. Train to the real target: sub-1:20 for 10 miles is 4:58 per km on average.
- [ ] 54\. Log the 5-mile time trial result and reset training paces from it.
- [ ] 55\. Build planned versus actual from your TODO: COROS scheduled workouts against what you did.
- [ ] 56\. Add the HRV-guided daily suggestion from your TODO: go hard, keep easy or rest.
- [ ] 57\. Make the e1RM trends exact: gym sets arrive through the Hevy connector, or a weekly Hevy export as the fallback.
- [ ] 58\. Count Hangar shoe distance from COROS runs (pick the shoe per run, defaulting to your current pair) alongside Strava gear.
- [ ] 59\. Pick a target 10-mile race and run a race campaign for it, with the pace quest from your TODO.
- [ ] 60\. Use a monthly parkrun as a free 5 km benchmark; your barcodes are already in Documents/Running.
- [ ] 61\. Import the six .tcx runs in Documents/Running to see your long-term trend.
- [ ] 62\. Add pre- and post-workout meal labels to the food log to learn what fuels your long runs.

### Life: listening

- [ ] 63\. Put thumbs up and down on the Command Deck, one tap per playlist or episode, and let the Sunday task read them from Odyssey.
- [ ] 64\. Let the daily task clear last week's unplayed episodes from Your Episodes (the connector can remove them), with your OK, so the queue stays a queue.
- [ ] 65\. Track the weekly musical-theatre share against your "only now and then" rule.
- [ ] 66\. Size podcasts to real gaps from your calendar and commute.
- [ ] 67\. Keep a running list of new artists you liked; the weekly refresh builds from it.
- [ ] 68\. Queue the right Arsenal podcast the morning after a match, using the free fixture feed.
- [ ] 69\. Keep a practice playlist for your current singing pieces, separate from discovery listening.
- [ ] 70\. Add a listening recap to the Life review: new artists, podcasts queued and liked.

### Life: attention and everyday life

- [ ] 71\. Set explicit targets: a daily TikTok cap and a weekly screen-time budget, reviewed every Sunday.
- [ ] 72\. Take Screen Time screenshots on the same day and in the same view each week, so the numbers compare.
- [ ] 73\. Let iOS App Limits enforce the TikTok cap; Odyssey records whether it held, and XP rewards it.
- [ ] 74\. Track pickups and first pickup time from the screenshots.
- [ ] 75\. Log singing practice (piece, minutes) and keep dated recordings on your Mac, so you can hear progress since your first attempts.
- [ ] 76\. Put rehearsals in Google Calendar so the Command Deck and the listening plan see them.
- [ ] 77\. Do the 2-minute shutdown every day; it's the input that makes the Life review worth reading.
- [ ] 78\. Protect one evening a week: from week 9 your timetable has career work every evening, 16-plus hours a week on top of the job and training.
- [ ] 79\. Track time with friends and family as a habit, so the plan doesn't quietly crowd it out.
- [ ] 80\. Every quarter, retire any metric or tracker you haven't looked at.

### Shared: Claude setup and automations

- [ ] 81\. Switch from the Cloudflare Developer Platform connector, which now describes itself as deprecated, to Cloudflare's API MCP server at mcp.cloudflare.com/mcp.
- [ ] 82\. Give each scheduled task only its own side's connectors; both current tasks carry all twelve; Strava belongs only on Life tasks, and Composio and Socialync on none.
- [ ] 83\. Never attach both Odyssey and Career HQ to one scheduled task; only a chat you start can see both.
- [ ] 84\. Move the weekly music focus out of the memory note into Odyssey, so memory keeps preferences and the history becomes queryable.
- [ ] 85\. Have every task write a sync\_runs row, so a task that silently stops shows red.
- [ ] 86\. Remove the Composio and Socialync connections you no longer use; keep Strava, which your subscription covers.
- [ ] 87\. Keep scheduled-task prompts in each repo under prompts/, so changes are reviewed and reversible.
- [ ] 88\. Move the nearly 20 unrelated skills (video, motion, brand) out of Job Scan's .claude/skills to user level, keeping its context lean.
- [ ] 89\. Add a CLAUDE.md to each project with commands, conventions and do-not-touch rules; none of your projects has one yet.
- [ ] 90\. Send File Janitor's weekly nudge to Odyssey's inbox instead of a Mac-only notification.

### Shared: engineering and security

- [ ] 91\. Reuse Odyssey's Access check (functions/\_middleware.js) in Career HQ instead of writing new sign-in code.
- [ ] 92\. Give each app its own Access application and service tokens, so revoking one never touches the other.
- [ ] 93\. Keep Job Scan's credentials.json and token.json out of any repo, as your TODO says; consider the macOS Keychain.
- [ ] 94\. Back up both D1 databases weekly with `wrangler d1 export` from GitHub Actions into a private backup repo.
- [ ] 95\. Batch KV writes: the free plan allows 1,000 a day, so the XP ledger stays at one write per build.
- [ ] 96\. Add Claude Code hooks: typecheck and tests when Claude stops, and a block on editing applied migrations.
- [ ] 97\. Test each MCP server in CI with a client call for every tool.
- [ ] 98\. Write each sync parser test-first against real, scrubbed payloads saved as fixtures.
- [ ] 99\. On the Intel Mac, prefer prebuilt x64 binaries and avoid native modules; Job Scan and Insights Team both hit Intel-only snags.
- [ ] 100\. Use the superpowers flow every time: brainstorm, spec, plan, subagent-driven build, review.

## Roadmap

Career HQ is usable by Sun 20 Dec and complete by Sun 17 Jan, two weeks before your plan's 31 Jan checkpoint asks for "CV, LinkedIn and tracker ready". My Odyssey's upgrades run over Christmas and finish by Sun 31 Jan. The two lanes never merge.

*Diagram: Work ships first, Life upgrades over Christmas, both done by 31 Jan (Roadmap · a Work lane and a Life lane, 11 Dec to 31 Jan)*

Each lane has its own gates. Work's first gate is using Career HQ three days running; Life's is every Odyssey source green, with COROS and Strava runs merged without duplicates. Later ideas (a Scriptable widget, a public "now" page, money tracking) wait until February, and none of them may cost money.

## Step-by-step handoff

Give Claude Code one prompt per session, inside the repo that prompt names, so each session only ever sees one side. Career HQ lives in a new private repo at `~/Code/career-hq`, outside Desktop and Documents so `node_modules` never syncs to iCloud; My Odyssey stays in Fitness-Lifestyle-RPG.

### Before you start (Fri 11 Dec, about 30 minutes)

- [x] Mark Decisions and answer Questions at the end of this doc.
- [x] Make Fitness-Lifestyle-RPG private (the repo's Settings, Change visibility), and confirm in GitHub Billing that Actions can't spend beyond the free allowance.
- [ ] Check `node -v` prints v24 or newer, then run `corepack enable`.
- [ ] Run `npx wrangler login` with the Cloudflare account that holds jmilne-portfolio and fitness-report.
- [x] Create an empty private GitHub repo named `career-hq`.
- [ ] Export this doc as Markdown and save it to Downloads as `life-and-work-design.md`.
- [ ] Download the attached Phase W1 plan, `2026-12-14-career-hq-phase-w1.md`, to Downloads.

### Prompt 0 (Fri 11 Dec, 20 minutes): set up Career HQ

```text
Create a new project at ~/Code/career-hq. Run git init and add the GitHub remote <your career-hq repo URL>.
Move ~/Downloads/life-and-work-design.md to docs/superpowers/specs/2026-12-10-life-and-work-design.md
and ~/Downloads/2026-12-14-career-hq-phase-w1.md to docs/superpowers/plans/.
Read both. This repo is the WORK app only: never add personal (Life) features or data here.
Do not write app code yet. Check node -v (need v24+), pnpm -v and npx wrangler whoami.
Create the D1 database "career-db" with wrangler and note its id in docs/setup-notes.md.
List anything the plan's Global Constraints need that is missing on this Mac.
Commit: "docs: add design and Phase W1 plan".
```

### Phase W1: Career HQ (Mon 14 to Sun 20 Dec)

These sessions use your plan's evening slots, so they replace this week's project time (see Risks).

| Session | Paste into Claude Code in \~/Code/career-hq | Done when |
| --- | --- | --- |
| Mon 14 Dec, 2 h | Use superpowers:subagent-driven-development to execute docs/superpowers/plans/2026-12-14-career-hq-phase-w1.md, Tasks 1 to 3. Stop after Task 3's review and show me the test output. | `pnpm test` passes for the scaffold, database and Access check |
| Tue 15 Dec, 2 h | Continue the Phase W1 plan with Tasks 4 and 5. | API and ingest tests pass |
| Thu 17 Dec, 2 h | Continue with Task 6, the MCP server, then list its tools from a local MCP client against wrangler dev. | The 8 tools match the plan |
| Sat 19 Dec, 4 h | Continue with Tasks 7 and 8: the app shell, Today, quick log and the seed from my plan. | Today shows the seeded checkpoints and cadence |
| Sun 20 Dec, 2 h | Do Task 9: deploy, turn on Access, create the service tokens, add the push command to Job Scan, then walk me through adding the Career HQ connector and installing the app on my iPhone and Mac. | Career HQ is on the Home Screen and Dock, and Claude answers "what's left before 3 Jan?" from it |

### Phase W1 tasks at a glance

| Task | Builds | Proof |
| --- | --- | --- |
| 1. Scaffold | pnpm monorepo, London-day helpers, CLAUDE.md, hooks | Day-boundary tests pass across the GMT and BST switches |
| 2. Database | First career-db migration and repository functions | Duplicate inserts are no-ops; upserts replace |
| 3. Access check | Access JWT verification ported from Odyssey's middleware, plus service-token scopes | Missing token, wrong audience and wrong email are refused; the dev bypass is refused in production |
| 4. App API | /api/today, week, entries, jobs, reviews | Today aggregation test with fixtures |
| 5. Ingest | /ingest/jobs and /ingest/entries (course progress arrives with /learn in W2) | A repeated post doesn't double-count |
| 6. MCP | /mcp with the 8 Work tools | A client lists and calls every tool |
| 7. App shell | Installable PWA: Today, pipeline, quick log, offline outbox | Component tests; installs on the iPhone |
| 8. Seed | Projects, checkpoints and weekly targets from your plan | Running the seed twice changes nothing |
| 9. Deploy and connect | Live Worker behind Access, service tokens, Claude connector, Job Scan push | Claude reads Career HQ from your phone |

### Phase W1 is done when

- [ ] Career HQ is on your iPhone Home Screen and Mac Dock, behind your Access email login.
- [ ] Job Scan's push fills the pipeline, and you can tick Applied from your phone.
- [ ] Claude answers "what's left before 3 Jan?" through the Career HQ connector.
- [ ] Nothing personal is in career-db.
- [ ] You've used Today three days running; that's the gate for W2.

### Phase L1, part 1: food log (Mon 21 to Sun 27 Dec)

The food log comes first, so it's ready for the new year. It replaces MacroFactor completely and costs nothing. It lives only in My Odyssey: a new Food tab on the Command Deck, served by Pages Functions on a new odyssey-db, with the first Claude tools on a new odyssey-mcp Worker.

What you'll be able to do:

- **Scan a barcode** with the iPhone camera. Safari has no built-in barcode reader, so the app uses the free `barcode-detector` library (ZXing compiled to WebAssembly). If a scan fails, you type the digits.
- **Search foods**: your own foods and recent items first, then Open Food Facts. A product it doesn't know is added once from the label and is yours from then on.
- **Log** by grams or servings into breakfast, lunch, dinner or snacks, with favourites and "copy yesterday's meal".
- **Build recipes** from ingredients in grams, with servings and a method. Logging a serving takes its totals from the ingredients.
- **See today's calories, protein, carbs and fat** against your targets.
- **Get recipe suggestions** that never use anything on your avoid list (bananas start on it):
  - in the app, your saved recipes ranked by how well they fit what's left of today's calories and protein;
  - from Claude, on your existing plan: ask "suggest a high-protein dinner under 700 kcal". Claude reads your targets, avoid list and recipes through the Odyssey connector, proposes recipes, and saves the ones you like. Saving refuses any recipe with an avoided ingredient.
- **Say "Not for me"** on any suggestion: pick the ingredient or the whole recipe and type why. The ingredient goes on your avoid list, or the recipe is hidden, with your reason, and Claude reads the reasons before it suggests again.
- **Targets that update every Monday** from last week's expenditure (details below), with the new numbers and the reason shown on the Command Deck and a one-tap undo.
- **Keep your history**: your MacroFactor export is imported once, so charts and the first expenditure estimate start from real data.

Rules the build follows:

- Open Food Facts is free with no key, but it allows 100 product lookups and 10 searches a minute ([API docs](https://openfoodfacts.github.io/openfoodfacts-server/api)). Every lookup goes through one Pages Function that searches your own foods first, caches products in D1 and sends a User-Agent naming the app.
- The avoid list matches food names, recipe ingredients and Open Food Facts ingredient text, ignoring case and plurals. An allergy match shows a warning before you log; a dislike or cutting-down match hides the food from suggestions.
- **Weekly targets.** The first build after 05:30 each Monday works out last week's expenditure as average daily intake minus the change in your 7-day weight trend (7,700 kcal per kg). Until there are two weeks of weights, it uses COROS and Apple Health energy instead. The new calorie target is that expenditure plus your goal (lose, keep or gain at a weekly rate you choose). It moves at most 200 kcal a week and never goes below a floor you set; protein stays fixed per kg of body weight. No extra cron is used: the existing 3-hourly build does it.
- **Weight** comes from Apple Health through a free Shortcut each morning, from your scale or typed in.

Paste into a Claude Code session on the Fitness-Lifestyle-RPG repo:

```text
Add the design doc to docs/superpowers/specs/2026-12-10-life-and-work-design.md in this repo.
This repo is the LIFE app only: never add job-search or portfolio features or data here.
Read the section "Phase L1, part 1: food log". Use superpowers:brainstorming on it, then superpowers:writing-plans,
and save the plan to docs/superpowers/plans/2026-12-21-odyssey-food-log.md.
Then use superpowers:subagent-driven-development to execute it.
Constraints: free only (Open Food Facts, barcode-detector, D1, Pages Functions, Workers Free); no MacroFactor and no paid
nutrition API; cache Open Food Facts in D1 and stay under its rate limits; every write is idempotent; days are Europe/London.
Check current docs with Context7 before coding against barcode-detector, Open Food Facts, Pages Functions or the MCP SDK.
```

Part 1 must cover:

1. Creating odyssey-db, with migrations for food\_items, recipes, recipe\_items, food\_logs, food\_targets, food\_avoid and weights.
2. The odyssey-mcp Worker behind Access with its own service token, starting with the five food tools: search\_foods, log\_food, get\_food\_day, suggest\_recipes and save\_recipe.
3. Pages Functions under /api/food: barcode lookup, search, log, day totals, recipes, targets, the avoid list and "Not for me", behind the existing Access check.
4. The Food tab: scanner, search, quick log, recipe builder, day totals, targets and avoid list, working offline.
5. The morning weight Shortcut and the Monday target update in the Python build.
6. A one-off import of your MacroFactor export into food\_logs and weights.
7. The Python build reading food\_logs, so nutrition charts and any XP that used MacroFactor keep working.
8. Removing the MacroFactor upload function and its KV key once the import is checked.

Part 1 is done when you can scan a supermarket barcode in the Home Screen app and log it in under 10 seconds; a recipe logs the right per-serving totals; Claude suggests three dinners without bananas and saves the one you pick; "Not for me" adds a food and your reason to the avoid list; a Monday target change shows with its reason; your MacroFactor history shows in the charts; and the MacroFactor code is gone.

### Phase L1, part 2: My Odyssey upgrade (Mon 28 Dec to Sun 3 Jan)

In the same repo, paste:

```text
This repo is the LIFE app only: never add job-search or portfolio features or data here.
Read docs/superpowers/specs/2026-12-10-life-and-work-design.md, section "Phase L1, part 2".
Use superpowers:brainstorming on it, then superpowers:writing-plans, and save the plan to
docs/superpowers/plans/2026-12-28-odyssey-phase-l1.md. Then use superpowers:subagent-driven-development to execute it.
```

Part 2 must cover:

1. Migrations in odyssey-db for sleep, gym sessions and sets, daily metrics, planned sessions, listening plans and feedback, habits, reviews, entries and sync runs.
2. The remaining Life tools on odyssey-mcp.
3. Sleep added to the morning Shortcut, with its ingest function.
4. The Python build reading odyssey-db, so readiness and XP include sleep, habits and gym sets.
5. Gym sets still arriving from Hevy through Strava, as today, with the Hevy connector as the fallback; runs from COROS and Strava merged by start time so nothing counts twice.
6. The Command Deck's Today strip: session, playlists with thumbs, food so far, habits, shutdown.
7. The new 20:47 evening sync task, and the listening tasks updated to use the Odyssey connector.
8. Notifications: at most three a day, and none between 21:30 and 05:30.
9. The Life half of the shared day plan: the evening sync writes tomorrow's commute, training and shutdown blocks to Google Calendar, following the rules in "The shared day plan".

Part 2 is done when the build is green with COROS and Strava runs merged without duplicates, sleep appears every morning, gym sets arrive nightly, three shutdowns are logged, and Claude answers "how did I sleep this week?" from Odyssey.

### Phase L2, part 1: places (Mon 18 to Sun 24 Jan)

Overland is a free, open-source GPS tracker for iPhone ([overland.p3k.app](https://overland.p3k.app/)). It logs your location in the background, queues points while you're offline, and posts them in batches of GeoJSON to a server you choose, or saves them to iCloud Drive. Since version 1.4 it can send custom headers, so it can use an Access service token like everything else.

**Start now, before the build:** install Overland, choose battery-saving mode and save to iCloud Drive. By 18 Jan you'll have five weeks of history to import, so the first insights aren't empty.

What you'll get in a new Places tab:

- **Today's timeline**: where you were and how you moved between places, on a map (Leaflet with OpenStreetMap tiles, both free).
- **Your places, named once**: Home, Office, Gym, rehearsals, parkrun. Odyssey groups stays of 10 minutes or more within about 100 m into visits, and asks you to name new places; naming one names every visit there.
- **A weekly time budget**: hours at home, the office, the gym, commuting, outdoors and social, against the week before.
- **Insights for the Sunday Life review**, each with one suggested change:
  - commute: door-to-door time by departure time and route, and the best window to leave; these measured times replace the day plan's 30-minute default;
  - mornings: what time you actually left home against your 5am training plan, and how late evenings out affect next-day readiness;
  - training: gym visits against plan, and how long each visit really takes;
  - errands: repeated short trips that could be batched into one;
  - active travel: short journeys you took by transit that would be a 15-minute walk;
  - listening: real commute lengths feed the morning podcast plan instead of calendar guesses.

Rules the build follows:

- Overland posts to a Pages Function at /ingest/location with the Overland service token in custom headers, and gets `{"result": "ok"}` back so it clears its queue. A batch is written in one D1 batch; repeated points are ignored.
- The Python build turns points into visits and trips each run, and works out each trip's mode (walk, run, cycle, train, car) from speed and Overland's motion data. Runs already in COROS are linked, not duplicated.
- Raw points are deleted after 90 days; visits, trips and named places stay. Reverse geocoding for new places uses OpenStreetMap's free Nominatim service, at most one request a second, with results cached.
- Location never leaves My Odyssey: not in Career HQ, the public demo or the portfolio write-up.

Paste into a Claude Code session on the Fitness-Lifestyle-RPG repo:

```text
This repo is the LIFE app only: never add job-search or portfolio features or data here.
Read docs/superpowers/specs/2026-12-10-life-and-work-design.md, section "Phase L2, part 1: places".
Use superpowers:brainstorming on it, then superpowers:writing-plans, and save the plan to
docs/superpowers/plans/2027-01-18-odyssey-places.md. Then use superpowers:subagent-driven-development to execute it.
Constraints: free only (Overland, D1, Pages Functions, Leaflet, OpenStreetMap tiles and Nominatim within their usage policies);
location is the most sensitive data in the app, so it stays behind Access, raw points are deleted after 90 days, and
nothing location-based is ever logged or published. Check current docs with Context7 before coding against Overland's API,
Leaflet or Nominatim.
```

Part 1 must cover:

1. Migrations for location\_points, places, visits and trips.
2. The /ingest/location function with an Overland service token, and a one-off import of the iCloud Drive history.
3. Visit and trip detection in the Python build, with tests on recorded days.
4. The Places tab: timeline, map, naming places and the weekly time budget.
5. The get\_places and name\_place tools on odyssey-mcp.
6. The six insights in the Sunday Life review.
7. The 90-day deletion of raw points.

Part 1 is done when a normal weekday appears as the right visits and trips, your main places are named, the Life review shows your week's time budget with at least one suggested change, and no raw point is older than 90 days.

Part 2 (Mon 25 to Sun 31 Jan) brings music, attention and the Life review, started the same way.

### Later phases

Start W2 and L2, part 2 (music, attention and the Life review) the same way: brainstorming on that phase of the design, then writing-plans, inside that app's repo. Plans for later phases are written when you reach them, so they use what the earlier phases taught us.

W2 adds the Work half of the shared day plan: the 21:37 task fills tomorrow's free slots with Career blocks, and Career HQ's Today shows them.

After W2, Career HQ gets a public demo for your portfolio: a separate deploy with its own database holding only dummy data, with no Access, no ingest and no MCP. Your real Career HQ stays private, and the demo never reads it.

## Risks, costs and security

Everything costs £0, and the biggest risk is still time: two apps compete with the quant plan for the same evenings.

| Risk | What it would cost | Mitigation |
| --- | --- | --- |
| The build eats the plan's evenings; Phase 0 of the quant plan ends Sun 3 Jan | A slipped checkpoint | Cap the build at the W1 sessions, then two sessions a week; L1 runs over the Christmas break |
| Separation slips | A job lands in the RPG, or sleep in Career HQ | Separate repos, databases and connectors; each task attaches one side; each app rejects the other side's entry kinds |
| Claude's connector and Access service tokens don't work together | Claude can't reach an app | Test it first in W1 Task 9; fallback: exclude /mcp from Access and check a bearer token in the Worker |
| COROS's unofficial API breaks | Runs and load stop arriving | The COROS connector covers the same data in the evening sync; raw payloads are kept for fixes |
| Runs arrive from both COROS and Strava | A run counted twice in load and XP | Merge runs whose start times are within 5 minutes, keeping COROS for heart rate and load and Strava for gear |
| Free-plan limits | Failed writes | Batched writes, one cron, one KV write per build |
| Claude-run syncs are less predictable than code | Missing or duplicate rows | Idempotent tools, sync\_runs logging, red status after two missed runs |
| Sensitive data | Health or job-search data exposed | Access on both apps, service tokens per app, private repos, no public pages, weekly D1 backups |
| Tracking fatigue | You stop opening the apps | A 2-minute daily cap and a monthly prune |
| Intel Mac tooling | Install failures | Node 24 LTS, no native modules |
| Location is the most sensitive data you'll store | Your home and routine exposed | Odyssey only, behind Access; raw points deleted after 90 days; never in Career HQ, the public demo or the portfolio write-up; a pause button in Overland |
| Background GPS drains the battery | You turn tracking off | Overland's battery-saving mode day to day; COROS already records runs in detail |

The free-plan numbers that matter: Workers allow 100,000 requests a day, with 10 ms of CPU and 50 subrequests per request ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)). D1 allows 5 million rows read and 100,000 written a day, with 5 GB of storage, and fails queries once a limit is hit ([D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)). KV allows 1,000 writes a day ([KV limits](https://developers.cloudflare.com/kv/platform/limits/)).

### Costs

| Item | Cost |
| --- | --- |
| Cloudflare Workers, Pages, D1, KV and Access | £0 on the free plans |
| GitHub private repos and Actions | £0 within GitHub Free's monthly Actions allowance |
| COROS, Hevy, Spotify, Gmail and Google Calendar connectors | £0 |
| Open Food Facts, Open-Meteo, football-data.org, TfL, the GitHub API, Deribit | £0 |
| iOS Shortcuts and Scriptable | £0 |
| Claude | Your existing plan; nothing extra |
| Strava and Runna | Your existing subscription, kept by choice; nothing new |

### Security rules for the build

- Both apps sit behind Cloudflare Access, and each verifies the Access token itself, as Odyssey's middleware already does.
- Each app has its own service tokens (Claude, Shortcuts, Job Scan); revoking one never touches the other app.
- Logs never contain tokens or request bodies.
- The dev-only bypass exists only in local development, and a test proves production refuses it.
- Nothing from UBS goes into either app.

## Decisions and questions

Mark each decision in the Your call column. Everything above is built on them, so "Change it" means I rework that part before Monday. For the questions, write in the last column; a blank keeps my default.

### Decisions

| # | Decision | Why | Your call |
| --- | --- | --- | --- |
| D1 | Two separate apps, My Odyssey (Life) and Career HQ (Work), sharing only your Google Calendar: no shared repo, database or login | You asked for personal and work to be kept apart; separate stores make a leak impossible rather than unlikely | Agreed |
| D2 | My Odyssey keeps its stack (Python build in Actions, Pages, KV, Access) and gains a D1 database and an MCP Worker | It works today; a rewrite would cost weeks for nothing you'd notice | Agreed |
| D3 | Career HQ is one Cloudflare Worker with D1, written in TypeScript and installed as a web app | One deploy and one database, free, on your iPhone and Mac | Agreed |
| D4 | Both apps sit behind Cloudflare Access with your email, plus service tokens for Claude, Shortcuts and Job Scan | Odyssey already works this way, so there are no passwords or passkeys to build | Agreed |
| D5 | Free only is binding: anything that needs a subscription or a purchase is out, including a free tier that later changes; your Strava and Runna subscription is the one exception | Your rule | Agreed |
| D6 | COROS and Strava for runs (Strava on your existing subscription), Hevy through Strava for gym sets, with the Hevy connector as the fallback | You're keeping the Strava and Runna subscription, so Strava costs nothing extra; Hevy already posts to Strava, and its free connector is the fallback | Agreed |
| D7 | Job Scan stays on your Mac and pushes its results to Career HQ | It needs your Gmail token and CV files, which stay on the Mac. Running it in GitHub Actions would need the Claude API, which is billed per use, to score jobs; Career HQ's Pipeline is the online view instead | Not sure If I can get a token in my github repo, this can go on my pages. |
| D8 | The Derivatives Pricing Course moves into Career HQ at /learn | It's career study, and progress stops living in one browser's storage | Agreed |
| D9 | Certifications (FRM, the Claude exam) are the one overlap: revision and XP stay in Odyssey's Life RPG, and Career HQ keeps each one's status and date for your CV (W2) | They go on your CV, so Work needs their status; the studying is still Life | Change it This will likely be the only overlap. These qualifications will be implemented into my CV |
| D10 | Career HQ is built first, then Odyssey over Christmas | Your plan's 31 Jan checkpoint needs the tracker, and Odyssey works today | Agreed |
| D11 | Both apps plan your days in Google Calendar: Life writes travel and training first, then Work fills the gaps | You asked for this overlap; the calendar is the only shared surface, and each app touches only its own tagged events |  |

### Questions

| # | Question | My default | Your answer |
| --- | --- | --- | --- |
| Q1 | Do certifications count as Life or Work? | Life, as RPG quests; your CV lists them either way | Both |
| Q2 | Is the free Hevy connector enough, with the CSV export as the fallback? | Yes | Get Data from Strava as this is free |
| Q3 | Should the food log land in L1 or L2? | L2, 18–31 Jan | L1 (I want to start improving food early next year) |
| Q4 | Do you want a separate Google calendar for career sessions? | Yes, named Career, so each side's tasks read only their own calendar | No, but I want them colour coordinated |
| Q5 | Which 10-mile race, and when? | No date; training aims at sub-1:20 without one | No date yet |
| Q6 | What daily TikTok cap and total screen budget? | 45 minutes of TikTok, and no total until you've seen two weeks of data | Default |
| Q7 | Football and the commute: in Odyssey or out? | In, as read-only cards on Today | In Odyssey |
| Q8 | How many notifications a day, and which quiet hours? | At most three a day, quiet from 22:00 to 07:00 | Quiet from 21:30-5:30. My aim is to wake up and exercise each morning (5am wake up) |
| Q9 | Which five Life habits? | Shutdown done, 15 minutes of FRM revision, training done, singing practice, no phone in the last 30 minutes |  |
| Q10 | Will Career HQ ever be public? | No; your portfolio site is the public face | Yes, but with dummy data. I will only have access to actual data |
| Q11 | Are your devices the 2020 Intel MacBook Pro and the iPhone 15? | Yes, as the RPG's Hangar lists them | Yes, unfortunately |
| Q12 | Which foods go on your avoid list, and why (allergy, dislike or cutting down)? What are your daily calorie and protein targets? | An empty list you fill in the app; targets carried over from MacroFactor | Bananas are a heavy no, but I would like a way to add them on Odyssey if there is a recipe suggestion I do not like. I want to say why. Additionally, make sure that the targets update once per week based on my expenditure from the past week. |

## Sources and API notes

These are the facts that shaped the plan, checked on 10 Dec 2026; recheck any that matter before building against them.

| Topic | What it means for the plan | Sources |
| --- | --- | --- |
| Strava API and MCP | Standard-tier developers need a Strava subscription from June 2026, and Strava's own MCP connector is for subscribers only, which your subscription covers, so Strava stays in My Odyssey | [TechRepublic](https://www.techrepublic.com/article/news-strava-api-scraping-crackdown/), [Strava MCP help](https://support.strava.com/hc/en-us/articles/46190267796237) |
| Hevy | The API needs Pro; the official Claude connector works on a free account; the app's CSV export (Profile, Settings, Export & Import Data) is the fallback | [Hevy connector](https://hevyapp.com/?p=18000), [Hevy export help](https://help.hevyapp.com/hc/en-us/articles/38001424401943), [apis.io](https://apis.io/providers/hevy/) |
| Spotify Web API | Since February 2026 Development Mode needs Premium, so playlists go through Claude's Spotify connector | [Spotify blog](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security), [migration guide](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide) |
| COROS and Apple Health | COROS can sync heart rate, sleep, steps, distances and workouts to Health, which the free sleep Shortcut reads | [COROS support](https://support.coros.com/hc/en-us/articles/360041549551) |
| Health Auto Export | Background automations need Premium, by subscription or one-off purchase, so a free Shortcut replaces it | [App Store](https://apps.apple.com/gb/app/health-export-health-data-csv-export-tool/id1115567069) |
| iOS web apps | Push works only for Home Screen web apps; iOS 26 opens Home Screen sites as web apps by default; no background sync | [firt.dev](https://firt.dev/notes/pwa-ios/), [MobiLoud](https://www.mobiloud.com/blog/progressive-web-apps-ios) |
| Screen Time | Usage data stays inside Apple's report-extension sandbox, even for native apps, so attention is logged by hand or by Shortcut | [Apple Developer Forums](https://developer.apple.com/forums/thread/817516) |
| Cloudflare Workers | Free plan: 100,000 requests a day, 10 ms CPU and 50 subrequests per request, 5 cron triggers per account; static asset requests are free | [Limits](https://developers.cloudflare.com/workers/platform/limits/), [pricing](https://developers.cloudflare.com/workers/platform/pricing/) |
| Cloudflare D1 | Free plan: 5 million rows read and 100,000 written a day, 5 GB total; enforced since 1 September 2026 | [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [changelog](https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/) |
| Cloudflare KV | Free plan: 1,000 writes a day, so Odyssey keeps one KV write per build | [KV limits](https://developers.cloudflare.com/kv/platform/limits/) |
| Cloudflare R2 | Needs an R2 subscription before first use, so raw payloads stay in D1 | [R2 get started](https://developers.cloudflare.com/r2/get-started/) |
| MCP on Workers | `createMcpHandler` serves a stateless MCP server with no Durable Object; state lives in D1 | [Handler API](https://developers.cloudflare.com/agents/model-context-protocol/apis/handler-api/), [remote MCP guide](https://developers.cloudflare.com/agents/model-context-protocol/guides/remote-mcp-server/) |
| Claude custom connectors | Available on Pro and Max; once added on web or desktop they work on mobile; servers can use a fixed key in a request header; calls come from Anthropic's servers | [Help centre](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp), [connectors FAQ](https://claude.com/docs/connectors/faq) |
| GitHub Actions | Public repos are free; private repos draw on GitHub Free's monthly allowance, now $12, about 2,000 standard Linux minutes | [GitHub docs](https://docs.github.com/en/billing/concepts/product-billing/github-actions), [dev.to summary](https://dev.to/kalemi/how-github-actions-pricing-works-m0o) |
| Your repos | Life: Fitness-Lifestyle-RPG. Work: portfolio, deribit-options-data, quant-project-template | [Fitness-Lifestyle-RPG](https://github.com/jamie-milne-98/Fitness-Lifestyle-RPG), [portfolio](https://github.com/jamie-milne-98/portfolio), [deribit-options-data](https://github.com/jamie-milne-98/deribit-options-data), [quant-project-template](https://github.com/jamie-milne-98/quant-project-template) |
