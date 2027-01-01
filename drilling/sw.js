// Keeps the Drilling Log Form working with no signal.
// Bump VERSION whenever this form or anything in ../shared changes so iPads pick up the new copy.
const PRE = 'dl-', VERSION = PRE + 'v7';
const FILES = ['./', './index.html', './app.js', './guide.js', './pdf.js', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png',
  '../shared/core.css', '../shared/core.js', '../shared/logo.png', '../shared/pdfkit.js', '../shared/sp.js', '../shared/live.js', '../shared/ref.js', '../reference/field-guide.md', '../sampling/pdf-lib.min.js'];
// Reference PDFs and the PDF viewer. The form still installs if one is missing. Copies already on the iPad are reused to save data,
// so give a PDF a new file name when it is replaced.
const DOCS = ['../shared/viewer/pdf.min.js', '../shared/viewer/pdf.worker.min.js', '../reference/lsa-rfp-rev15.pdf', '../reference/probe-rfp-rev2.pdf', '../reference/krbca-format-ver3.pdf'];

const fill = async () => { const c = await caches.open(VERSION); for (const f of FILES) if (!(await c.match(f))) await c.add(f); };
const guides = async () => { const c = await caches.open(VERSION); for (const f of DOCS) if (!(await c.match(f))) { const old = await caches.match(f); if (old) await c.put(f, old); else await c.add(f).catch(() => {}); } };
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(guides).then(() => self.skipWaiting())));
// Only clears this form's own old copies. The other field forms share this web address.
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Opening the form with signal also puts back any file missing from the offline copy.
  if (e.request.mode === 'navigate') e.waitUntil(fill().catch(() => {}).then(guides));
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && !new URL(e.request.url).search) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(async () => {
    const c = await caches.open(VERSION), m = await c.match(e.request, { ignoreSearch: true });
    return m || (e.request.mode === 'navigate' ? c.match('./index.html') : Response.error());
  }));
});
