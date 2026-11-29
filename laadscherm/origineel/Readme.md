# Original white splash screen (archive)

Saved on 2026-11-14 before the seasonal/new white loading screen (`laadscherm/onk-laadscherm.js`) was put on every page.

- `splash-origineel.html` holds the exact original block (CSS + markup + script).
- The original block is still inside every page, hidden by the loader (`#onk-splash{visibility:hidden!important}`) so its own ready signal keeps working.
- To see the original screen again on any page: add `?laadscherm=uit` to the address.
- To switch the new loading screen off on all pages: `python3 ~/.claude/projects/-Users-ritchie-Desktop-De-Samenkomst-de-Bijbel/memory/splash/add-splash.py "<project folder>" --remove-loader`.
