# attic

Files that nothing in the repository uses any more. They are kept here rather
than deleted, so nothing is lost if one turns out to be wanted.

| What | Why it is here |
| --- | --- |
| `downloads/*.vsix` | twelve old builds. The download page links only the current one (`public/downloads/omlang-0.10.3.vsix`); the version list links to GitHub releases, not to these files |
| `api/init-db-route.js` | the table setup route. Nothing calls it now: the save route creates the table itself when it is missing |

One file did not come here: `docs/images/visual-mode.png` was deleted instead.
The experiment guard refuses a picture that is not the product's own, and it
was right to.

Delete the folder whenever you are sure. Nothing in the site, the compiler or
the tests reads from it.
