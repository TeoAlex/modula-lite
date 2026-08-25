/**
 * Light / dark appearance for the albums settings editor (localStorage, default light).
 */

import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useState,
} from '@wordpress/element';
import {
	APPEARANCE_DARK,
	APPEARANCE_LIGHT,
	readStoredAppearance,
	syncDocumentAppearance,
	toggleAppearance,
	writeStoredAppearance,
} from '../constants/settingsEditorAppearance';

/** @type {import('react').Context<null | Record<string, unknown>>} */
const SettingsEditorAppearanceContext = createContext(null);

/**
 * @param {Object}      props
 * @param {import('react').ReactNode} props.children
 */
export function SettingsEditorAppearanceProvider({ children }) {
	const [appearance, setAppearance] = useState(() => {
		const initial = readStoredAppearance();
		syncDocumentAppearance(initial);
		return initial;
	});

	const setAppearanceMode = useCallback((next) => {
		setAppearance(next);
		writeStoredAppearance(next);
	}, []);

	const toggleAppearanceMode = useCallback(() => {
		setAppearance((current) => {
			const next = toggleAppearance(current);
			writeStoredAppearance(next);
			return next;
		});
	}, []);

	const value = useMemo(
		() => ({
			appearance,
			isDark: appearance === APPEARANCE_DARK,
			isLight: appearance === APPEARANCE_LIGHT,
			setAppearance: setAppearanceMode,
			toggleAppearance: toggleAppearanceMode,
		}),
		[appearance, setAppearanceMode, toggleAppearanceMode]
	);

	return (
		<SettingsEditorAppearanceContext.Provider value={value}>
			{children}
		</SettingsEditorAppearanceContext.Provider>
	);
}

export function useSettingsEditorAppearance() {
	const ctx = useContext(SettingsEditorAppearanceContext);
	if (!ctx) {
		throw new Error(
			'useSettingsEditorAppearance must be used within SettingsEditorAppearanceProvider'
		);
	}
	return ctx;
}
