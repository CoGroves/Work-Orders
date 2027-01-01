# Reference documents

What the field forms open offline. Only put documents here that are fine to share publicly.

| File | Document | Form |
|---|---|---|
| `mon-rfp-rev8.pdf` | KDHE Monitoring RFP, Revision 8 (April 2019) | Groundwater sampling |
| `lsa-rfp-rev15.pdf` | KDHE LSA RFP, Revision 15 (March 2021) | Drilling |
| `probe-rfp-rev2.pdf` | KDHE Probe Survey RFP, Revision 2 (February 2016) | Drilling |
| `krbca-format-ver3.pdf` | KDHE Limited KRBCA Report Format, Version 3 (April 2019) | Drilling |
| `ks-article-30.pdf` | Article 30, water well construction and plugging (June 2013) | Well plugging |
| `ks-article-12.pdf` | Article 12, Groundwater Exploration and Protection Act (May 2011), text copy made from the original | Well plugging |
| `field-guide.md` | Copy of the "Field Apps: Field Instructions" doc | All three, under How to Use |

- The short rules for each form are in its `guide.js`. Each rule names its document and PDF page.
- Replacing a PDF: give the new one a new file name, then update `guide.js` and `sw.js` for that form.
- `field-guide.md` is exported from the doc as markdown with the logo line removed. Refresh it with every app update. Keep the headings Well Plug, GW Sampling and Drilling Log, because each form looks for its own.
