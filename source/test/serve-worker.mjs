/* Runs the real service locally for the browser tests: node serve-worker.mjs <port> <app origin> */
import { createRequire } from 'module'; import fs from 'fs';
const { Miniflare } = createRequire((process.env.TOOLS || '/tmp/npm') + '/x.js')('miniflare');
const mf = new Miniflare({ host:'127.0.0.1', port:+process.argv[2], modules:true, script:fs.readFileSync(new URL('../worker/src/index.js', import.meta.url), 'utf8'), compatibilityDate:'2025-06-01', durableObjects:{ REMINDERS:{ className:'Reminders', useSQLite:true } }, bindings:{ FORGE_CODE:'setup-code-1', APP_ORIGIN:process.argv[3], CONTACT:'https://app.test/' } }); await mf.ready; console.log('ready');
