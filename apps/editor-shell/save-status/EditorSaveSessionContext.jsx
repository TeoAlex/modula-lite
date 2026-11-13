/**
 * React binding of the editor save session (ADR 0059): one session per
 * mounted editor, the parts that register with it, the merged save state and
 * the leave confirmation. An editor opts in by mounting the provider; without
 * it the top bar shows no Save control and the save state is the write
 * queue's alone.
 */
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from '@wordpress/element';
import { createEditorSaveSession } from './editorSaveSession';
import { mergeEditorSaveStatus } from './editorSaveStatusView';
import { useTakeoverSaveStatus } from './TakeoverSaveStatusContext';
import { useLeaveConfirmation } from './useLeaveConfirmation';

const EditorSaveSessionContext = createContext(null);

/**
 * @param {Object}                    props
 * @param {string[]}                  props.order          Part keys in save order; read once, on mount.
 * @param {string[]}                  props.firstSaveOrder The same keys for a never-saved document; read once, on mount.
 * @param {() => boolean}             props.isFirstSave    Asked when a save starts; the latest one passed is used.
 * @param {import('react').ReactNode} props.children
 */
export function EditorSaveSessionProvider({
	order,
	firstSaveOrder,
	isFirstSave,
	children,
}) {
	const isFirstSaveRef = useRef(isFirstSave);
	isFirstSaveRef.current = isFirstSave;
	const [session] = useState(() =>
		createEditorSaveSession({
			order,
			firstSaveOrder,
			isFirstSave: () => isFirstSaveRef.current(),
		})
	);

	return (
		<EditorSaveSessionContext.Provider value={session}>
			<EditorLeaveGuard />
			{children}
		</EditorSaveSessionContext.Provider>
	);
}

/**
 * Leaving the page (close, reload, the back link, any navigation) asks first
 * while a session part has unsaved changes, a running save included (its
 * parts stay unsaved until the response). Writes that still autosave do not
 * ask, as before the editor save.
 */
function EditorLeaveGuard() {
	const session = useSessionSnapshot(useContext(EditorSaveSessionContext));
	useLeaveConfirmation(Boolean(session?.hasUnsavedChanges));
	return null;
}

/**
 * @param {Object|null} session
 * @return {{ status: string, hasUnsavedChanges: boolean, errorMessage: string }|null} Live session state.
 */
function useSessionSnapshot(session) {
	const subscribe = useCallback(
		(listener) => (session ? session.subscribe(listener) : () => {}),
		[session]
	);
	const status = useSyncExternalStore(subscribe, () =>
		session ? session.getStatus() : null
	);
	const hasUnsavedChanges = useSyncExternalStore(subscribe, () =>
		session ? session.hasUnsavedChanges() : false
	);
	const failure = status === 'error' ? session.getError() : null;
	const errorMessage = failure
		? String(failure.error?.message ?? failure.error)
		: '';
	return useMemo(
		() => (session ? { status, hasUnsavedChanges, errorMessage } : null),
		[session, status, hasUnsavedChanges, errorMessage]
	);
}

/**
 * The editor save session's state and actions, or null outside a provider.
 *
 * @return {{ status: string, hasUnsavedChanges: boolean, errorMessage: string, save: () => Promise<string>, retry: () => Promise<string> }|null} Session view; `save` and `retry` never reject.
 */
export function useEditorSaveSession() {
	const session = useContext(EditorSaveSessionContext);
	const snapshot = useSessionSnapshot(session);
	return useMemo(
		() =>
			snapshot && {
				...snapshot,
				save: session.save,
				retry: session.retry,
			},
		[session, snapshot]
	);
}

/**
 * The save state the top bar shows: the session merged with the write queue
 * of parts that still autosave. Outside a session provider it is the queue's.
 *
 * @return {import('./editorSaveStatusView').EditorSaveStatus} Status, error message and whether Retry applies.
 */
export function useEditorSaveStatus() {
	const queue = useTakeoverSaveStatus();
	const session = useSessionSnapshot(useContext(EditorSaveSessionContext));
	return mergeEditorSaveStatus(queue, session);
}

/**
 * Registers one part with the editor's save session for as long as the
 * calling component is mounted. The latest `hasUnsavedChanges` and `save`
 * passed are the ones the session calls. A successful `save` must make the
 * state it sent the part's baseline, so an edit made during the request keeps
 * `hasUnsavedChanges()` true.
 *
 * @param {Object}              part
 * @param {string}              part.key               One of the provider's order keys.
 * @param {() => boolean}       part.hasUnsavedChanges
 * @param {() => Promise<void>} part.save              Rejects on failure.
 * @param {boolean}             [part.saveOnFirstSave] Saved in every first save, even without unsaved changes of its own.
 * @return {() => void} Call when the part's unsaved changes may have changed.
 * @throws {Error} Outside an `EditorSaveSessionProvider`.
 */
export function useEditorSavePart({
	key,
	hasUnsavedChanges,
	save,
	saveOnFirstSave = false,
}) {
	const session = useContext(EditorSaveSessionContext);
	if (!session) {
		throw new Error(
			'useEditorSavePart must be used within EditorSaveSessionProvider'
		);
	}
	const latestRef = useRef({ hasUnsavedChanges, save });
	latestRef.current = { hasUnsavedChanges, save };

	useEffect(
		() =>
			session.registerPart({
				key,
				hasUnsavedChanges: () => latestRef.current.hasUnsavedChanges(),
				save: () => latestRef.current.save(),
				saveOnFirstSave,
			}),
		[session, key, saveOnFirstSave]
	);

	return session.notifyChange;
}
