# Common base

The same folder, unchanged, in every desktop app: language, app color, notice of new versions and the link for bugs and
ideas. To change something, change it here, raise `BASE` in `core.js` and copy the whole folder to the other apps. What an
app needs to be different is passed to `createBase()`; the folder is never edited for one app.

| File | What |
|---|---|
| `core.js` | Pure rules: comparing versions, when to check, contrast of the color, languages. No DOM |
| `texts.js` | Texts of the base in English and Spanish |
| `base.js` | `createBase(options)`: settings, `t()`, color, check for versions, and the contents of its two dialogs |
| `common.css` | Look of those contents, from the variables listed at the top of the file |

What the app must do:
- `createBase({ app, repo, texts, version, openUrl, storage, fetch, onChange })`, then `base.localize()` when it starts and in `onChange('lang')`.
- Use `var(--accent)` and `var(--on-accent)` for the color of the app, with its own values in `:root`. Colors that mean
  something never use them.
- Show `base.settingsBody()` and `base.updateBody(found)` in its own dialogs, and call `base.check()` when it starts.
- Allow `https://api.github.com` in `connect-src`, the only connection the base makes. It can be turned off.
- Open links in the browser from the native side, only those under the address of its own repository.
