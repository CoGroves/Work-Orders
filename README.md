# Larsen & Associates - field forms

The `gh-pages` branch hosts the **Well Abandonment Form** iPad web app at
https://cogroves.github.io/Work-Orders/

- Works offline once added to the iPad home screen (Safari > Share > Add to Home Screen).
- Jobs are loaded from a link or job file made in the office with `make_job.py`; all entries stay on the iPad.
- No site data is stored in this repository.

To update the form: edit `index.html`, bump `VERSION` in `sw.js`, and commit to `gh-pages`.
