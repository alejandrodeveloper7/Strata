// The common base with the data of this app. Everything that shows a text imports `t` from here.
import { createBase } from './common/base.js';
import { TEXTS } from './i18n.js';
import * as io from './io.js';

export const REPO = 'alejandrodeveloper7/Strata';
/** Variables of styles.css that follow the background color. */
const GREYS = 'bg bar app logic scene field planned mut obj'.split(' ');
let changed = () => {};
/** `fn(name)` runs when the person changes the language or a color. */
export const onBaseChange = (fn) => { changed = fn; };
export const base = createBase({ app: 'Strata', repo: REPO, texts: TEXTS, greys: GREYS, lift: 0.05, version: await io.appVersion().catch(() => ''), openUrl: io.openUrl, onChange: (name) => changed(name) });
export const { t } = base;
