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

/** @typedef {'saved' | 'saving' | 'error'} TakeoverSaveUiStatus */

const TakeoverSaveStatusContext = createContext(null);

/**
 * @param {{ children: import('react').ReactNode }} props
 */
export function TakeoverSaveStatusProvider({ children }) {
	const inFlightRef = useRef(0);
	const [status, setStatus] = useState(
		/** @type {TakeoverSaveUiStatus} */ ('saved')
	);
	const [errorMessage, setErrorMessage] = useState('');

	const runPersistTask = useCallback(async (fn) => {
		inFlightRef.current += 1;
		setErrorMessage('');
		setStatus('saving');
		try {
			await fn();
			inFlightRef.current -= 1;
			if (inFlightRef.current <= 0) {
				inFlightRef.current = 0;
				setStatus('saved');
			}
		} catch (e) {
			inFlightRef.current -= 1;
			if (inFlightRef.current <= 0) {
				inFlightRef.current = 0;
			}
			setStatus('error');
			setErrorMessage(e?.message || String(e));
			throw e;
		}
	}, []);

	const clearError = useCallback(() => {
		setErrorMessage('');
		setStatus('saved');
	}, []);

	const value = useMemo(
		() => ({ runPersistTask, status, errorMessage, clearError }),
		[runPersistTask, status, errorMessage, clearError]
	);

	return (
		<TakeoverSaveStatusContext.Provider value={value}>
			{children}
		</TakeoverSaveStatusContext.Provider>
	);
}

/**
 * Hook for takeover save UI and wrapping async REST work.
 *
 * @return {Object} Save status and `runPersistTask` wrapper.
 */
export function useTakeoverSaveStatus() {
	const ctx = useContext(TakeoverSaveStatusContext);
	if (!ctx) {
		return {
			runPersistTask: async (fn) => {
				await fn();
			},
			status: /** @type {TakeoverSaveUiStatus} */ ('saved'),
			errorMessage: '',
			clearError: () => {},
		};
	}
	return ctx;
}
