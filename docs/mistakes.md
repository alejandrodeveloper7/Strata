# Mistakes already made (do not repeat)

**M-001 · Dropping a box on a line did nothing**
Clickable lines sit above the rows, so `elementFromPoint` returned the line. `under()` skips everything inside an SVG.

**M-002 · Same plan, different file after opening it**
The sample built its objects with another key order than `normalize()`, so saving an unchanged plan rewrote every line.
Plans always come out of `normalize()`; a test compares both texts.

## Build and release
- Tags are not pushed by hand: CI creates the tag on merge.
- Build with MSVC on CI so `WebView2Loader.dll` is linked statically; FileDescription needs the rcedit step.
- `[hidden]` loses against a class with `display`: it is `!important` in styles.css.
