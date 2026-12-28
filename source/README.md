# FORGE, Revision 06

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
