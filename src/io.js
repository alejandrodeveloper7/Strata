// Files and dialogs. The only module that knows about Tauri; in a plain browser (used for tests) it falls back to
// file inputs and downloads. A "source" is a path (app) or a File (browser).
const T = window.__TAURI__;
export const IS_TAURI = !!(T && T.core);
const inv = (cmd, args, opts) => T.core.invoke(cmd, args, opts);

export const fileName = (src) => String(typeof src === 'string' ? src : src.name).replace(/^.*[\\/]/, '');
export const dirOf = (path) => path.replace(/[\\/][^\\/]*$/, '');
const sepOf = (path) => (path.includes('\\') ? '\\' : '/');
export const join = (dir, name) => dir + sepOf(dir) + name;

export async function readBytes(src) {
  if (typeof src !== 'string') return new Uint8Array(await src.arrayBuffer());
  return new Uint8Array(await inv('read_bytes', { path: src }));
}
export const exists = (path) => (IS_TAURI ? inv('file_exists', { path }) : Promise.resolve(false));
export const dataDir = () => inv('data_dir');
export const removeFile = (path) => inv('remove_file', { path });

/** Write text (temp file + rename in the app). */
export async function writeText(path, text) {
  if (IS_TAURI) return inv('write_text', { path, text });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text])); a.download = fileName(path); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Pick files. filters = [{ name, extensions }]. → array of sources (empty when cancelled). */
export async function pickFiles(filters, multiple = false) {
  if (IS_TAURI) {
    const p = await T.dialog.open({ filters, multiple });
    return p ? [p].flat() : [];
  }
  return new Promise((done) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.multiple = multiple; inp.accept = filters[0].extensions.map((e) => '.' + e).join(',');
    inp.onchange = () => done([...inp.files]); inp.oncancel = () => done([]);
    inp.click();
  });
}
/** Where to save. → path or null. In the browser the name itself is used for the download. */
export const pickSave = (defaultPath, filters) => (IS_TAURI ? T.dialog.save({ defaultPath, filters }) : Promise.resolve(fileName(defaultPath)));

/** Files dropped on the window. `hover(bool)` shows the overlay, `drop(sources)` receives them. */
export function onDrop({ hover, drop }) {
  if (IS_TAURI) {
    T.webview.getCurrentWebview().onDragDropEvent(({ payload: p }) => {
      if (p.type === 'enter' || p.type === 'over') hover(true);
      else { hover(false); if (p.type === 'drop' && p.paths.length) drop(p.paths); }
    });
    return;
  }
  window.addEventListener('dragover', (e) => { e.preventDefault(); hover(true); });
  window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) hover(false); });
  window.addEventListener('drop', (e) => { e.preventDefault(); hover(false); if (e.dataTransfer.files.length) drop([...e.dataTransfer.files]); });
}

export function setTitle(title) {
  document.title = title;
  if (IS_TAURI) T.window.getCurrentWindow().setTitle(title).catch(() => {});
}
/** Run `save` before the window closes. A failed save asks nothing: the caller keeps its own recovery copy. */
export function onClose(save) {
  if (!IS_TAURI) return;
  const w = T.window.getCurrentWindow();
  w.onCloseRequested(async (e) => { e.preventDefault(); if (await save() !== false) w.destroy(); });
}
