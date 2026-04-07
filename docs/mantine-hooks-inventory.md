# Inventar `@mantine/hooks` (referință)

**Sursă canonică (API public exportat):**  
[github.com/mantinedev/mantine — `packages/@mantine/hooks/src/index.ts`](https://github.com/mantinedev/mantine/blob/master/packages/%40mantine/hooks/src/index.ts)

Documentație per hook: [mantine.dev/hooks](https://mantine.dev/hooks/package/).

Pachetul este **standalone** (în practică doar **React** ca peer); nu e nevoie de Mantine UI.

**Instalare (când avem nevoie):**

```bash
npm install @mantine/hooks
```

```js
import { useDisclosure, useMergedRef } from '@mantine/hooks';
```

**Modula:** import **nominal** pentru tree-shaking; bundle-ul admin WordPress crește cu fiecare modul tras.

---

## Lista completă exporturilor (din `index.ts`)

Numele sunt exact cum se importă din `@mantine/hooks`. Versiunea urmează repo-ul Mantine **master**; la upgrade verifică din nou `index.ts`.

### Hook-uri & API-uri correlate

| Export | Doc (pattern URL) |
|--------|-------------------|
| `useDebouncedCallback` | `/hooks/use-debounced-callback` |
| `useClickOutside` | `/hooks/use-click-outside` |
| `useClipboard` | `/hooks/use-clipboard` |
| `useColorScheme` | `/hooks/use-color-scheme` |
| `useCounter` | `/hooks/use-counter` |
| `useDebouncedState` | `/hooks/use-debounced-state` |
| `useDebouncedValue` | `/hooks/use-debounced-value` |
| `useDocumentTitle` | `/hooks/use-document-title` |
| `useDocumentVisibility` | `/hooks/use-document-visibility` |
| `useFocusReturn` | `/hooks/use-focus-return` |
| `useDidUpdate` | `/hooks/use-did-update` |
| `useFocusTrap` | `/hooks/use-focus-trap` |
| `useForceUpdate` | `/hooks/use-force-update` |
| `useId` | `/hooks/use-id` |
| `useIdle` | `/hooks/use-idle` |
| `useInterval` | `/hooks/use-interval` |
| `useIsomorphicEffect` | `/hooks/use-isomorphic-effect` |
| `useListState` | `/hooks/use-list-state` |
| `useLocalStorage` | `/hooks/use-local-storage` |
| `readLocalStorageValue` | (helper storage) |
| `useSessionStorage` | `/hooks/use-session-storage` |
| `readSessionStorageValue` | (helper storage) |
| `useMediaQuery` | `/hooks/use-media-query` |
| `useMergedRef` | `/hooks/use-merged-ref` |
| `mergeRefs` | `/hooks/use-merged-ref` |
| `assignRef` | `/hooks/use-merged-ref` |
| `useMouse` | `/hooks/use-mouse` |
| `useMousePosition` | `/hooks/use-mouse` |
| `useMove` | `/hooks/use-move` |
| `clampUseMovePosition` | `/hooks/use-move` |
| `usePagination` | `/hooks/use-pagination` |
| `useQueue` | `/hooks/use-queue` |
| `usePageLeave` | `/hooks/use-page-leave` |
| `useReducedMotion` | `/hooks/use-reduced-motion` |
| `useScrollIntoView` | `/hooks/use-scroll-into-view` |
| `useResizeObserver` | `/hooks/use-resize-observer` |
| `useElementSize` | `/hooks/use-resize-observer` |
| `useShallowEffect` | `/hooks/use-shallow-effect` |
| `useToggle` | `/hooks/use-toggle` |
| `useUncontrolled` | `/hooks/use-uncontrolled` |
| `useViewportSize` | `/hooks/use-viewport-size` |
| `useWindowEvent` | `/hooks/use-window-event` |
| `useWindowScroll` | `/hooks/use-window-scroll` |
| `useIntersection` | `/hooks/use-intersection` |
| `useHash` | `/hooks/use-hash` |
| `useHotkeys` | `/hooks/use-hotkeys` |
| `getHotkeyHandler` | `/hooks/use-hotkeys` |
| `useFullscreenDocument` | `/hooks/use-fullscreen` |
| `useFullscreenElement` | `/hooks/use-fullscreen` |
| `useLogger` | `/hooks/use-logger` |
| `useHover` | `/hooks/use-hover` |
| `useValidatedState` | `/hooks/use-validated-state` |
| `useOs` | `/hooks/use-os` |
| `useSetState` | `/hooks/use-set-state` |
| `useInputState` | `/hooks/use-input-state` |
| `useEventListener` | `/hooks/use-event-listener` |
| `useDisclosure` | `/hooks/use-disclosure` |
| `useFocusWithin` | `/hooks/use-focus-within` |
| `useNetwork` | `/hooks/use-network` |
| `useTimeout` | `/hooks/use-timeout` |
| `useTextSelection` | `/hooks/use-text-selection` |
| `usePrevious` | `/hooks/use-previous` |
| `useFavicon` | `/hooks/use-favicon` |
| `useHeadroom` | `/hooks/use-headroom` |
| `useScrollDirection` | `/hooks/use-scroll-direction` |
| `useEyeDropper` | `/hooks/use-eye-dropper` |
| `useInViewport` | `/hooks/use-in-viewport` |
| `useMutationObserver` | `/hooks/use-mutation-observer` |
| `useMutationObserverTarget` | `/hooks/use-mutation-observer` |
| `useMounted` | `/hooks/use-mounted` |
| `useStateHistory` | `/hooks/use-state-history` |
| `useMap` | `/hooks/use-map` |
| `useSet` | `/hooks/use-set` |
| `useThrottledCallback` | `/hooks/use-throttled-callback` |
| `useThrottledState` | `/hooks/use-throttled-state` |
| `useThrottledValue` | `/hooks/use-throttled-value` |
| `useIsFirstRender` | `/hooks/use-is-first-render` |
| `useOrientation` | `/hooks/use-orientation` |
| `useFetch` | `/hooks/use-fetch` |
| `useRadialMove` | `/hooks/use-radial-move` |
| `normalizeRadialValue` | `/hooks/use-radial-move` |
| `useScrollSpy` | `/hooks/use-scroll-spy` |
| `useScroller` | `/hooks/use-scroller` |
| `useFileDialog` | `/hooks/use-file-dialog` |
| `useLongPress` | `/hooks/use-long-press` |
| `useSelection` | `/hooks/use-selection` |
| `useFloatingWindow` | `/hooks/use-floating-window` |
| `useCollapse` | `/hooks/use-collapse` |
| `useHorizontalCollapse` | `/hooks/use-collapse` |

`index.ts` exportă și `export * from './utils/index.js'` — utilitare comune (ex. `clamp` folosit împreună cu `useMove`); vezi fișierele din [același pachet pe GitHub](https://github.com/mantinedev/mantine/tree/master/packages/%40mantine/hooks/src).

Exportă și **tipuri TypeScript** (`UseMediaQueryOptions`, `UseDisclosureHandlers`, …) — utile dacă migrați la TS sau JSDoc `@typedef` din declarații.

---

## Relevanță foarte scurtă pentru Modula (`settings-editor` / admin)

| Prioritate | Exemple | Notă |
|------------|---------|------|
| Ridicată | `useClickOutside`, `useDisclosure`, `useMergedRef`, `useElementSize` / `useResizeObserver`, `useDebouncedValue` | Aliniat la UI takeover, refs dnd-kit, preview; `useDebouncedValue` poate înlocui hook-ul local dacă unificați. |
| Medie | `useHotkeys`, `useScrollIntoView`, `useIntersection`, `useInViewport`, `useReducedMotion`, `useWindowEvent`, `useLocalStorage`, `useClipboard`, `useTimeout`, `useMounted`, `useMove` / `useRadialMove` | a11y, performanță, preferințe UI; move overlap cu focus/crop existent. |
| Scăzută / atenție | `useFetch`, `useDocumentTitle`, `useFavicon` | **Nu** folosiți `useFetch` în loc de TanStack Query; titlu/favicon în admin WP sunt de obicei irelevante. |

---

## Recomandări

1. **Versiune:** pin pe aceeași major ca docs install ([Mantine get started](https://mantine.dev/hooks/package/)); verifică `index.ts` pe branch-ul/tag-ul folosit.
2. **Arhitectură:** vezi `docs/modula-v2-frontend-audit-llm.md` — date server rămân la TanStack.
3. **Inventarul de mai sus** e derivat direct din [exporturile public din `index.ts`](https://github.com/mantinedev/mantine/blob/master/packages/%40mantine/hooks/src/index.ts); la diferențe față de master, GitHub câștigă.

---

*Document informativ; `@mantine/hooks` nu e dependență până la instalare explicită în `package.json`.*
