// Keeps the Well Abandonment form working with no signal.
// Bump VERSION whenever index.html changes so iPads pick up the new copy.
const VERSION = 'wa-v19';
const FILES = ['./', './index.html', './app.js', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png', './shared/sp.js', './shared/live.js',
  './shared/pdfkit.js', './shared/logo.png', './sampling/pdf-lib.min.js', './pdf.js', './guide.js', './shared/ref.js', './reference/field-guide.md'];
// Reference PDFs and the PDF viewer. The form still installs if one is missing. Copies already on the iPad are reused to save data,
// so give a PDF a new file name when it is replaced.
const DOCS = ['./shared/viewer/pdf.min.js', './shared/viewer/pdf.worker.min.js', './reference/ks-article-30.pdf', './reference/ks-article-12.pdf'];
const fill = async () => { const c = await caches.open(VERSION); for (const f of FILES) if (!(await c.match(f))) await c.add(f); };
const guides = async () => { const c = await caches.open(VERSION); for (const f of DOCS) if (!(await c.match(f))) { const old = await caches.match(f); if (old) await c.put(f, old); else await c.add(f).catch(() => {}); } };

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(guides).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('wa-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Network first for the page (so updates arrive when there is signal), cache when offline.
self.addEventListener('fetch', e => {
  // Only this site's own files. SharePoint requests must fail for real when there is no signal.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Opening the form with signal also puts back any file missing from the offline copy.
  if (e.request.mode === 'navigate') e.waitUntil(fill().catch(() => {}).then(guides));
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok && new URL(e.request.url).origin === location.origin) {
        const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy));
      }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })
      .then(m => m || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
