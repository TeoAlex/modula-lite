/**
 * Takeover write queue: one "Saved / Saving… / error" state, plus the time of
 * the latest success, for the writes an editor runs through `runPersistTask`.
 * Unsaved changes and Save belong to the editor save session (ADR 0059,
 * `EditorSaveSessionContext`); the top bar merges both views.
 *
 * Kept for its callers: the gallery editor's items and post-fields parts run
 * their save requests through it, and the extension host exposes it to Pro
 * flows (an older Pro still writes Apply preset, video, folder/ZIP import and
 * the watermark settings through it). The rules live in `saveStatusModel`;
 * this provider serializes writes and re-renders on change.
 */
import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { applyRestPostStatus } from './restPostStatus';
import {
	createSaveStatusState,
	deriveSaveStatus,
	dismissSaveFailures,
	finishWrite,
	queueWrite,
	startWrite,
	writeFailed,
	writeSucceeded,
} from './saveStatusModel';

const TakeoverSaveStatusContext = createContext(null);

const INITIAL_VIEW = deriveSaveStatus(createSaveStatusState());

/**
 * @param {{ children: import('react').ReactNode }} props
 */
export function TakeoverSaveStatusProvider({ children }) {
	/** Serializes writes so two writes of one document cannot race. */
	const persistQueueRef = useRef(Promise.resolve());
	const saveStateRef = useRef(createSaveStatusState());
	const postStatusSyncRef = useRef(null);
	/** @type {import('react').MutableRefObject<PersistTaskGuard|null>} */
	const persistTaskGuardRef = useRef(null);
	/** @type {import('react').MutableRefObject<Set<(result: unknown) => void>>} */
	const writeResultListenersRef = useRef(new Set());
	const [view, setView] = useState(INITIAL_VIEW);

	const refreshStatus = useCallback(() => {
		const next = deriveSaveStatus(saveStateRef.current);
		setView((prev) =>
			prev.status === next.status &&
			prev.errorMessage === next.errorMessage &&
			prev.saveErrorMessage === next.saveErrorMessage &&
			prev.savedAt === next.savedAt
				? prev
				: next
		);
	}, []);

	const registerPostStatusSync = useCallback((fn) => {
		postStatusSyncRef.current = typeof fn === 'function' ? fn : null;
	}, []);

	/*
	 * An editor can wrap each queued write, e.g. to store its unsaved items
	 * before a write that changes them on the server. The gallery editor's items
	 * part does, for the Pro flows that still write through the queue (an older
	 * Pro's Apply preset, video, folder/ZIP import and watermark settings).
	 */
	const registerPersistTaskGuard = useCallback((guard) => {
		persistTaskGuardRef.current = guard;
		return () => {
			if (persistTaskGuardRef.current === guard) {
				persistTaskGuardRef.current = null;
			}
		};
	}, []);

	/*
	 * Hear the result of every queued write that succeeded, e.g. to read the
	 * saved-state marker the server returns with it (recovery copy).
	 */
	const subscribeWriteResults = useCallback((listener) => {
		writeResultListenersRef.current.add(listener);
		return () => writeResultListenersRef.current.delete(listener);
	}, []);

	/** An acknowledgement recovers only its own owner; other failures remain visible. */
	const runPersistTask = useCallback(
		async (fn, owner) => {
			const state = saveStateRef.current;
			queueWrite(state);
			refreshStatus();
			const execute = async () => {
				startWrite(state);
				refreshStatus();
				try {
					const guard = persistTaskGuardRef.current;
					const result = await (guard ? guard(fn, owner) : fn());
					applyRestPostStatus(result, postStatusSyncRef.current);
					writeResultListenersRef.current.forEach((listener) =>
						listener(result)
					);
					writeSucceeded(state, owner);
					return result;
				} catch (error) {
					writeFailed(state, owner, error);
					throw error;
				} finally {
					finishWrite(state);
					refreshStatus();
				}
			};
			const next = persistQueueRef.current.then(execute);
			// The caller receives the rejection; the queue continues because the failure stays in state.
			persistQueueRef.current = next.catch(refreshStatus);
			return next;
		},
		[refreshStatus]
	);

	// Notice dismissal leaves the save indicator failure until that owner recovers.
	const clearError = useCallback(() => {
		dismissSaveFailures(saveStateRef.current);
		refreshStatus();
	}, [refreshStatus]);

	const value = useMemo(
		() => ({
			runPersistTask,
			...view,
			clearError,
			registerPostStatusSync,
			registerPersistTaskGuard,
			subscribeWriteResults,
		}),
		[
			runPersistTask,
			view,
			clearError,
			registerPostStatusSync,
			registerPersistTaskGuard,
			subscribeWriteResults,
		]
	);

	return (
		<TakeoverSaveStatusContext.Provider value={value}>
			{children}
		</TakeoverSaveStatusContext.Provider>
	);
}

/**
 * Runs a queued write in place of calling it directly; resolves or rejects
 * with the write's result.
 *
 * @callback PersistTaskGuard
 * @param {() => unknown | Promise<unknown>} task  The queued write.
 * @param {string|symbol}                    owner Its save status owner.
 * @return {Promise<unknown>} The write's result.
 */

/**
 * Save status and the `runPersistTask(fn, owner)` wrapper. A write with an
 * explicit owner recovers only that owner. Without one, the calling hook
 * instance is the owner, so retries from the same producer still recover.
 * Outside a provider, writes run directly and the status stays saved.
 * `registerPersistTaskGuard(guard)` makes one guard run each queued write
 * (the latest registered wins) and returns its unregister.
 * `subscribeWriteResults(listener)` hears each successful queued write's
 * result and returns its unsubscribe.
 *
 * @return {Object} Save status, `runPersistTask`, `clearError`, `registerPostStatusSync`, `registerPersistTaskGuard`, `subscribeWriteResults`.
 */
export function useTakeoverSaveStatus() {
	const ctx = useContext(TakeoverSaveStatusContext);
	const ownerRef = useRef(null);
	if (ownerRef.current === null) {
		ownerRef.current = Symbol('takeover-write');
	}
	const persist = ctx?.runPersistTask;
	const runPersistTask = useCallback(
		(fn, owner = ownerRef.current) => {
			return persist ? persist(fn, owner) : Promise.resolve().then(fn);
		},
		[persist]
	);
	return useMemo(
		() => ({
			...INITIAL_VIEW,
			clearError: () => {},
			registerPostStatusSync: () => {},
			registerPersistTaskGuard: () => () => {},
			subscribeWriteResults: () => () => {},
			...ctx,
			runPersistTask,
		}),
		[ctx, runPersistTask]
	);
}
