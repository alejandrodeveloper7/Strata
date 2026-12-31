// Dialogs. modal() resolves with the value of the button that was pressed, or null when dismissed.
import { h } from './dom.js';
import { t } from '../setup.js';

let open = 0;
export const modalOpen = () => open > 0;

/**
 * modal({ title, body, buttons: [{ label, value, primary, danger, check }], wide, cancel })
 * `cancel` is false, or the text of the button that dismisses it.
 * `check()` runs before closing: return a message to keep the dialog open and show it.
 */
export function modal({ title, body, buttons, wide = false, cancel = true }) {
  return new Promise((done) => {
    const before = document.activeElement;
    const err = h('div.modal-err', { hidden: true });
    const close = (v) => { open--; back.remove(); before?.focus?.(); done(v); };
    const press = (b) => {
      const msg = b.check?.();
      if (msg) { err.textContent = msg; err.hidden = false; } else close(b.value);
    };
    const foot = h('div.modal-foot', h('div.spacer'), cancel && h('button', { onclick: () => close(null) }, cancel === true ? t('cancel') : cancel),
      buttons.map((b) => h(`button${b.primary ? '.primary' : ''}${b.danger ? '.danger-ghost' : ''}`, { onclick: () => press(b) }, b.label)));
    const box = h(`div.modal${wide ? '.wide' : ''}`, { role: 'dialog', 'aria-label': title }, h('h3', title), h('div.modal-body', body), err, foot);
    const back = h('div.modal-back', box);
    back.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') close(null);
      if (e.key === 'Enter' && !['TEXTAREA', 'BUTTON'].includes(e.target.tagName)) { e.preventDefault(); const b = buttons.find((x) => x.primary); if (b) press(b); }
      if (e.key === 'Tab') { // keep the focus inside
        const f = [...box.querySelectorAll('button, input, select, textarea')].filter((x) => !x.disabled && x.offsetParent);
        const end = e.shiftKey ? f[0] : f.at(-1);
        if (document.activeElement === end) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0]).focus(); }
      }
    });
    open++;
    document.body.append(back);
    (box.querySelector('.modal-body input:not([type=checkbox]):not([type=radio]), .modal-body select') ?? box.querySelector('.modal-foot .primary') ?? foot.querySelector('button')).focus();
  });
}

export const confirm = (title, text, label, danger = false) =>
  modal({ title, body: h('p', text), buttons: [{ label, value: true, primary: !danger, danger }] });

/** One text field. `check(value)` returns a message when it is not valid. */
export async function prompt(title, { label, value = '', ok = t('ok'), check }) {
  const inp = h('input', { value, spellcheck: false });
  const v = await modal({ title, body: h('label', label, inp), buttons: [{ label: ok, value: true, primary: true, check: () => check?.(inp.value) }] });
  return v ? inp.value : null;
}
