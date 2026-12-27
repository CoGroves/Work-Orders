# Environmental Services by Larsen & Associates - field forms

The `gh-pages` branch hosts the **Well Abandonment Form** iPad web app.

- Field app: https://cogroves.github.io/Work-Orders/
- Office page to make a job link: https://cogroves.github.io/Work-Orders/make.html

## Office: send a job to the field
1. Open the Make Job Link page and pick the site's `WO <Site> PLUG.xlsx`. It is read in the browser only; nothing is uploaded.
2. Check the site info and wells, then Copy, Email or Text the link, or show the QR code to the tech.
3. Updated the work order? Make and send a new link. A job nobody has started is replaced; a started job keeps every field entry and only takes the office changes (new wells, work-order depths, locks, site info).

## Field: use it
- Open the link on the iPad with signal (or scan the QR code). Add the app to the Home Screen once (Safari > Share > Add to Home Screen); after that it works offline.
- Entries stay on the iPad. Print / Save PDF and Send data file get the results back to the office.

No site data is stored in this repository.

To update the app: edit `index.html`, bump `VERSION` in `sw.js`, and commit to `gh-pages`.
