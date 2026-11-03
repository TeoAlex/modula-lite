# Editor appearance preference is stored; only resolved appearance is painted

Gallery editor and albums editor share one **editor appearance preference** (`light` | `dark` | `system`) in `modula-settings-editor-appearance`. CSS and DOM paint only the **resolved editor appearance**. `system` follows the OS at load, and again when a preference is chosen (choosing System again repaints from the OS scheme of that moment).

Paint attributes stay resolved (`data-appearance` on the app root and takeover mount, `data-modula-se-appearance` on `<html>` for the shared pre-React boot shell of both editors) because tokens and selectors are light/dark only. Albums formerly used their own `data-modula-ae-appearance`; it was folded into the shared attribute when both editors moved onto the shared shell.

Considered: put `system` on those attributes and duplicate tokens under `@media (prefers-color-scheme)`. Rejected — CSS would need a second tree or an attribute value it never matches.

Considered: a live `matchMedia` listener. Rejected — an OS change would repaint mid-session without an explicit preference change.

Both editors share the key so one person gets one chrome preference. That is a storage contract, not a shared npm package (ADR 0012). When the shared key is empty or invalid, a leftover albums-only `modula-albums-editor-appearance` `light` or `dark` is copied into the shared key once, by the shared boot script and by the shared appearance logic, in either editor.
