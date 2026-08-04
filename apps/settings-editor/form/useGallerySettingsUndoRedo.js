import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from '@wordpress/element';

const DEBOUNCE_MS = 400;
const MAX_PAST = 50;
/**
 * When the store serializes exactly like the redo-branch head but differs from `lastSnapshot`,
 * an external sync is echoing the pre-undo document — not a new user edit. A wall-clock cap
 * allowed a mistaken `commit` after long-running echoes and cleared `future`. While this
 * shape holds, always re-apply `lastSnapshot` and never `commit`. Recreating the redo head
 * manually without Redo is a rare edge case.
 *
 * Handle that shape synchronously in the debounce `useEffect` (before arming the timer) so we
 * do not spin: timer → ghost → `bump()` → new `stackVersion` → unstable `useMemo` return value
 * → child effects re-run → echo again.
 *
 * Symmetric case after **redo** (`future` empty): external sync may echo the document at the
 * tail of `past` (pre-redo); re-apply `lastSnapshot` the same way so debounce does not commit.
 */

/**
 * @param {import('@tanstack/react-form').ReactFormApi<any>}                                        form
 * @param {(v: Record<string, Record<string, unknown>>) => Record<string, Record<string, unknown>>} cloneGroupedSettings
 */
export function useGallerySettingsUndoRedo(form, cloneGroupedSettings) {
	const canonicalSerialize = useCallback(
		(values) => JSON.stringify(cloneGroupedSettings(values ?? {})),
		[cloneGroupedSettings]
	);

	const pastRef = useRef(
		/** @type {Record<string, Record<string, unknown>>[]} */ ([])
	);
	const futureRef = useRef(
		/** @type {Record<string, Record<string, unknown>>[]} */ ([])
	);
	const lastSnapshotRef = useRef(
		cloneGroupedSettings(form.store.state.values)
	);
	const debounceTimerRef = useRef(
		/** @type {ReturnType<typeof setTimeout>|null} */ (null)
	);
	const pendingSerializedRef = useRef(
		canonicalSerialize(form.store.state.values)
	);
	const [stackVersion, setStackVersion] = useState(0);

	const bump = useCallback(() => {
		setStackVersion((v) => v + 1);
	}, []);

	const subscribeForm = useCallback(
		(onChange) => form.store.subscribe(onChange),
		[form]
	);
	const getSerializedSnapshot = useCallback(
		() => canonicalSerialize(form.store.state.values),
		[form, canonicalSerialize]
	);

	const serialized = useSyncExternalStore(
		subscribeForm,
		getSerializedSnapshot,
		getSerializedSnapshot
	);

	/**
	 * Full reset: new document from server (refetch / replace). Clears undo/redo stacks.
	 * Optional `values` avoids reading TanStack store one tick behind `form.reset`.
	 *
	 * @param {Record<string, Record<string, unknown>>} [values]
	 */
	const syncCheckpointFromForm = useCallback(
		(values) => {
			const source =
				values !== undefined ? values : form.store.state.values;
			pastRef.current = [];
			futureRef.current = [];
			lastSnapshotRef.current = cloneGroupedSettings(source);
			pendingSerializedRef.current = canonicalSerialize(source);
			if (debounceTimerRef.current) {
				clearTimeout(debounceTimerRef.current);
				debounceTimerRef.current = null;
			}
			bump();
		},
		[form, cloneGroupedSettings, bump, canonicalSerialize]
	);

	/**
	 * @param {Record<string, Record<string, unknown>>} [values]
	 */
	const adoptCheckpointFromForm = useCallback(
		(values) => {
			const source =
				values !== undefined ? values : form.store.state.values;
			lastSnapshotRef.current = cloneGroupedSettings(source);
			pendingSerializedRef.current = canonicalSerialize(source);
			if (debounceTimerRef.current) {
				clearTimeout(debounceTimerRef.current);
				debounceTimerRef.current = null;
			}
			bump();
		},
		[form, cloneGroupedSettings, bump, canonicalSerialize]
	);
	useEffect(() => {
		const ser = serialized;
		const liveCanonical = canonicalSerialize(form.store.state.values);
		const lastCanonical = canonicalSerialize(lastSnapshotRef.current);

		// After undo/redo (or any programmatic align), store + lastSnapshot already match.
		// Do not arm the debounce timer — a second pass used to flush and clear `future`,
		// making undo appear to "not work" and killing redo.
		if (liveCanonical === lastCanonical) {
			if (debounceTimerRef.current) {
				clearTimeout(debounceTimerRef.current);
				debounceTimerRef.current = null;
			}
			pendingSerializedRef.current = liveCanonical;
			return undefined;
		}

		// Redo-head echo: store matches `future` top but `lastSnapshot` is the post-undo document.
		// Fix synchronously — do not arm debounce + ghost + `bump()` (that thrashed renders).
		const futureTopSync = futureRef.current.at(-1);
		if (futureTopSync !== undefined) {
			const futureTopSyncSer = canonicalSerialize(futureTopSync);
			if (
				liveCanonical === futureTopSyncSer &&
				liveCanonical !== lastCanonical
			) {
				if (debounceTimerRef.current) {
					clearTimeout(debounceTimerRef.current);
					debounceTimerRef.current = null;
				}
				const restoreSync = cloneGroupedSettings(
					lastSnapshotRef.current
				);
				form.reset(restoreSync);
				pendingSerializedRef.current = canonicalSerialize(restoreSync);
				return undefined;
			}
		}

		if (pendingSerializedRef.current === ser) {
			return undefined;
		}

		pendingSerializedRef.current = ser;

		if (debounceTimerRef.current) {
			clearTimeout(debounceTimerRef.current);
		}

		debounceTimerRef.current = window.setTimeout(() => {
			debounceTimerRef.current = null;
			const values = form.store.state.values;
			const snapSerCanon = canonicalSerialize(values);
			const lastSerCanon = canonicalSerialize(lastSnapshotRef.current);
			const futureTop = futureRef.current.at(-1);
			const futureTopSer =
				futureTop !== undefined ? canonicalSerialize(futureTop) : null;
			const isRedoHeadGhost =
				futureTopSer !== null &&
				snapSerCanon === futureTopSer &&
				snapSerCanon !== lastSerCanon;
			if (snapSerCanon === lastSerCanon) {
				return;
			}
			// Store briefly matched the redo branch head while `lastSnapshot` already
			// reflects the post-undo document — do not treat as a new edit.
			if (isRedoHeadGhost) {
				const restore = cloneGroupedSettings(lastSnapshotRef.current);
				form.reset(restore);
				pendingSerializedRef.current = canonicalSerialize(restore);
				// No `bump()` — past/future unchanged; bumping spun `stackVersion` and re-renders.
				return;
			}
			pastRef.current.push(cloneGroupedSettings(lastSnapshotRef.current));
			if (pastRef.current.length > MAX_PAST) {
				pastRef.current.shift();
			}
			futureRef.current = [];
			lastSnapshotRef.current = cloneGroupedSettings(values);
			pendingSerializedRef.current = snapSerCanon;
			bump();
		}, DEBOUNCE_MS);

		return () => {
			if (debounceTimerRef.current) {
				clearTimeout(debounceTimerRef.current);
				debounceTimerRef.current = null;
			}
		};
	}, [serialized, form, cloneGroupedSettings, bump, canonicalSerialize]);

	const undo = useCallback(() => {
		if (debounceTimerRef.current) {
			clearTimeout(debounceTimerRef.current);
			debounceTimerRef.current = null;
		}
		if (pastRef.current.length === 0) {
			return;
		}
		const target = pastRef.current.pop();
		if (!target) {
			return;
		}
		const futurePushSnapshot = cloneGroupedSettings(
			form.store.state.values
		);
		futureRef.current.push(futurePushSnapshot);
		form.reset(target);
		// Use `target` (restored document), not `form.store.state.values` — TanStack
		// `reset` can leave the store one tick behind; reading the store here made
		// `lastSnapshot` still the pre-undo state so debounce later matched `future`
		// head and committed, clearing redo and undo visually "not working".
		const applied = cloneGroupedSettings(target);
		lastSnapshotRef.current = applied;
		pendingSerializedRef.current = canonicalSerialize(applied);
		bump();
	}, [form, cloneGroupedSettings, bump, canonicalSerialize]);

	const redo = useCallback(() => {
		if (debounceTimerRef.current) {
			clearTimeout(debounceTimerRef.current);
			debounceTimerRef.current = null;
		}
		if (futureRef.current.length === 0) {
			return;
		}
		const target = futureRef.current.pop();
		if (!target) {
			return;
		}
		const pastPushSnapshot = cloneGroupedSettings(form.store.state.values);
		pastRef.current.push(pastPushSnapshot);
		if (pastRef.current.length > MAX_PAST) {
			pastRef.current.shift();
		}
		form.reset(target);
		const applied = cloneGroupedSettings(target);
		lastSnapshotRef.current = applied;
		pendingSerializedRef.current = canonicalSerialize(applied);
		bump();
	}, [form, cloneGroupedSettings, bump, canonicalSerialize]);

	const canUndo = pastRef.current.length > 0;
	const canRedo = futureRef.current.length > 0;

	return useMemo(
		() => ({
			undo,
			redo,
			canUndo,
			canRedo,
			syncCheckpointFromForm,
			adoptCheckpointFromForm,
			stackVersion,
		}),
		[
			undo,
			redo,
			canUndo,
			canRedo,
			syncCheckpointFromForm,
			adoptCheckpointFromForm,
			stackVersion,
		]
	);
}
