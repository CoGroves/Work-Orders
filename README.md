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

## Other field forms (each is its own app with its own icon)

| Form | On the iPad | Office page to make a job link |
|---|---|---|
| Groundwater Sampling | https://cogroves.github.io/Work-Orders/sampling/ | https://cogroves.github.io/Work-Orders/sampling/make.html |

- To load a job into the home-screen app: copy the link, open the icon, tap **Paste job link**.
- **Make PDFs** builds the sampling form, KDHE event summary and Pace chain of custody as PDF files on the iPad, with signatures. The blank backgrounds (`pace.pdf`, `kdhe.pdf`) come from the office workbook; if Pace revises its form, replace the file and check the positions in `sampling/pdf.js`.
- The sampling form's Excel copy uses the same layout as the current `Sampling Form.xlsx`.
- `shared/` holds code shared with other field forms. After changing it or the form, bump `VERSION` in `sampling/sw.js`.
