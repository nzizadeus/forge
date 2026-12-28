# FORGE, version 7

A personal fitness app. Plain HTML, CSS and JavaScript, no frameworks, no paid services.

    python3 build.py --public        # out/forge-public.html, no personal data
    python3 build.py --public --app  # dist/, installable and works offline
    node test/engine.test.cjs        # training rules (28 checks)
    python3 build.py --sample && python3 test/app.test.py   # whole app in a browser, needs Playwright
    python3 build.py --public --app && python3 test/offline.test.py

| File | Holds |
| --- | --- |
| src/data.js | Exercises, routine templates, empty app state |
| src/engine.js | Progression, records, estimates, merging, import, export |
| src/store.js | Saving on the phone, daily versions, photos, online copy |
| src/ui.js, sheets.js, actions.js | Screens, bottom sheets, what each control does |
| src/heat.js, icons.js, app.css | The approved Revision 05 look |
| src/demo.js | Invented sample history, stored separately |
| src/personal.js | NOT INCLUDED. Your starting data. Never upload it to a public repository. |

Put `personal.js` in `src/` to build your own version. `.gitignore` skips it for git, but not for files dragged into GitHub's website.

To change the saved format: raise `SCHEMA` in data.js and add one step to `MIGRATE` in engine.js. The old state is kept automatically before any upgrade.

## Coaching (version 7)
`src/coach.js` holds every rule as plain functions (rings, target, streaks, milestones, report, messages, reminder plan). `src/coachui.js` draws them. `src/push.js` is the phone side of notifications.

## Reminder service
`worker/` is a small Cloudflare Worker that sends reminders while the app is closed. It fits the free plan. Messages are encrypted on the phone; the service stores only the times and the encrypted text, and makes its own signing key, which never leaves it.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/nzizadeus/forge/tree/main/source/worker)

Or from a computer: `cd worker && npx wrangler deploy && npx wrangler secret put FORGE_CODE`. Then in the app: Settings, Notifications, Connect service.

## More tests
    node test/coach.test.cjs
    node test/worker.test.mjs                 needs miniflare@4 and http_ece
    python3 test/coach.app.test.py
    python3 test/upgrade.test.py <live build folder> <backup.json>
