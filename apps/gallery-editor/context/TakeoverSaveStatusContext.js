/**
 * Takeover: aggregate "Saving… / Saved" state for settings autosave and image REST writes.
 */
import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { applyRestPostStatus } from '../utils/applyRestPostStatus';

/** @typedef {'saved' | 'saving' | 'unsaved' | 'error'} TakeoverSaveUiStatus */

const TakeoverSaveStatusContext = createContext(null);

/**
 * @param {{ children: import('react').ReactNode }} props
 */
export function TakeoverSaveStatusProvider({ children }) {
	const persistQueueRef = useRef(Promise.resolve());
	const saveStateRef = useRef({
		active: 0,
		pending: 0,
		dirty: { settings: false, 'preview-items': false },
		failures: new Map(),
		recovered: new Set(),
		dismissed: new Set(),
	});
	const postStatusSyncRef = useRef(null);
	const [status, setStatus] = useState(
		/** @type {TakeoverSaveUiStatus} */ ('saved')
	);
	const [errorMessage, setErrorMessage] = useState('');
	const [saveErrorMessage, setSaveErrorMessage] = useState('');

	const refreshStatus = useCallback(() => {
		const state = saveStateRef.current;
		const failure = state.failures.values().next().value;
		setSaveErrorMessage(failure || '');
		const notice = Array.from(state.failures).find(
			([owner]) => !state.dismissed.has(owner)
		);
		setErrorMessage(notice?.[1] || '');
		if (state.failures.size > 0) {
			setStatus('error');
			return;
		}
		if (state.active > 0) {
			setStatus('saving');
			return;
		}
		const hasPending =
			state.pending > 0 || Object.values(state.dirty).some(Boolean);
		setStatus(hasPending ? 'unsaved' : 'saved');
	}, []);

	const setDirty = useCallback(
		(owner, dirty) => {
			const state = saveStateRef.current;
			state.dirty[owner] = Boolean(dirty);
			// A successful write may still have newer edits to confirm before its failure can clear.
			if (!dirty && state.recovered.has(owner)) {
				state.failures.delete(owner);
				state.dismissed.delete(owner);
				state.recovered.delete(owner);
			}
			refreshStatus();
		},
		[refreshStatus]
	);
	const setPreviewItemsDirty = useCallback(
		(dirty) => setDirty('preview-items', dirty),
		[setDirty]
	);
	const setSettingsDirty = useCallback(
		(dirty) => setDirty('settings', dirty),
		[setDirty]
	);
	const registerPostStatusSync = useCallback((fn) => {
		postStatusSyncRef.current = typeof fn === 'function' ? fn : null;
	}, []);

	/** An acknowledgement recovers only its own persistence boundary; other failures remain visible. */
	const runPersistTask = useCallback(
		async (fn, owner) => {
			const state = saveStateRef.current;
			state.pending += 1;
			refreshStatus();
			const execute = async () => {
				state.active += 1;
				refreshStatus();
				try {
					const result = await fn();
					applyRestPostStatus(result, postStatusSyncRef.current);
					state.recovered.add(owner);
					if (!state.dirty[owner]) {
						state.failures.delete(owner);
						state.dismissed.delete(owner);
						state.recovered.delete(owner);
					}
					return result;
				} catch (error) {
					state.recovered.delete(owner);
					state.failures.set(owner, String(error?.message ?? error));
					state.dismissed.delete(owner);
					throw error;
				} finally {
					state.active -= 1;
					state.pending -= 1;
					refreshStatus();
				}
			};
			const next = persistQueueRef.current.then(execute);
			// The caller receives rejection; queue continuation is safe because the failure remains in UI state.
			persistQueueRef.current = next.catch(refreshStatus);
			return next;
		},
		[refreshStatus]
	);

	// Notice dismissal leaves the top-bar failure intact until that write boundary recovers.
	const clearError = useCallback(() => {
		const state = saveStateRef.current;
		for (const owner of state.failures.keys()) {
			state.dismissed.add(owner);
		}
		refreshStatus();
	}, [refreshStatus]);

	const value = useMemo(
		() => ({
			runPersistTask,
			status,
			errorMessage,
			saveErrorMessage,
			clearError,
			setPreviewItemsDirty,
			setSettingsDirty,
			registerPostStatusSync,
		}),
		[
			runPersistTask,
			status,
			errorMessage,
			saveErrorMessage,
			clearError,
			setPreviewItemsDirty,
			setSettingsDirty,
			registerPostStatusSync,
		]
	);

	return (
		<TakeoverSaveStatusContext.Provider value={value}>
			{children}
		</TakeoverSaveStatusContext.Provider>
	);
}

/**
 * Hook for takeover save UI and wrapping async REST work. Writes with an explicit
 * owner recover only that target/boundary. The default producer identity supports
 * existing retries; consumers that remount or multiplex targets supply a stable owner.
 *
 * @return {Object} Save status and `runPersistTask` wrapper.
 */
export function useTakeoverSaveStatus() {
	const ctx = useContext(TakeoverSaveStatusContext);
	const ownerRef = useRef(null);
	if (ownerRef.current === null) {
		ownerRef.current = Symbol('gallery-write');
	}
	const persist = ctx?.runPersistTask;
	// Existing callers can retry with a fresh callback; producer identity remains stable.
	const runPersistTask = useCallback(
		(fn, owner = ownerRef.current) => {
			return persist ? persist(fn, owner) : Promise.resolve().then(fn);
		},
		[persist]
	);
	return useMemo(
		() => ({
			status: /** @type {TakeoverSaveUiStatus} */ ('saved'),
			errorMessage: '',
			saveErrorMessage: '',
			clearError: () => {},
			setPreviewItemsDirty: () => {},
			setSettingsDirty: () => {},
			registerPostStatusSync: () => {},
			...ctx,
			runPersistTask,
		}),
		[ctx, runPersistTask]
	);
}
