# Editor appearance preference is stored; only resolved appearance is painted

Gallery editor and albums editor share one **editor appearance preference** (`light` | `dark` | `system`) in `modula-settings-editor-appearance`. CSS and DOM paint only the **resolved editor appearance**. `system` follows the OS at load.

Paint attributes stay resolved (`data-appearance` on the app root and takeover mount, `data-modula-se-appearance` on `<html>` for gallery boot, `data-modula-ae-appearance` for albums) because tokens and selectors are light/dark only.

Considered: put `system` on those attributes and duplicate tokens under `@media (prefers-color-scheme)`. Rejected — CSS would need a second tree or an attribute value it never matches.

Considered: a live `matchMedia` listener. Rejected — an OS change would repaint mid-session without an explicit preference change.

Both editors share the key so one person gets one chrome preference. That is a storage contract, not a shared npm package (ADR 0012). When the shared key is empty or invalid, a leftover albums-only `modula-albums-editor-appearance` `light` or `dark` is copied into the shared key once.
