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
	/** Any failure while overlapping persists are in flight — last success must not hide it. */
	const anyFailureInWaveRef = useRef(false);
	const [status, setStatus] = useState(
		/** @type {TakeoverSaveUiStatus} */ ('saved')
	);
	const [errorMessage, setErrorMessage] = useState('');

	const runPersistTask = useCallback(async (fn) => {
		inFlightRef.current += 1;
		const isWaveStart = inFlightRef.current === 1;
		if (isWaveStart) {
			anyFailureInWaveRef.current = false;
			setErrorMessage('');
			setStatus('saving');
		}
		try {
			await fn();
		} catch (e) {
			inFlightRef.current -= 1;
			if (inFlightRef.current < 0) {
				inFlightRef.current = 0;
			}
			anyFailureInWaveRef.current = true;
			setStatus('error');
			setErrorMessage(
				e?.message !== undefined && e?.message !== null
					? String(e.message)
					: String(e)
			);
			throw e;
		}
		inFlightRef.current -= 1;
		if (inFlightRef.current < 0) {
			inFlightRef.current = 0;
		}
		if (inFlightRef.current === 0 && !anyFailureInWaveRef.current) {
			setStatus('saved');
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
