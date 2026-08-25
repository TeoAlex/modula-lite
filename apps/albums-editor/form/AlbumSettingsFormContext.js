import { createContext, useContext } from '@wordpress/element';

const AlbumSettingsFormContext = createContext(null);

/**
 * Mirrors the return value of `useAlbumSettingsForm` (same folder).
 *
 * @typedef {Object} AlbumSettingsFormBundle
 * @property {Object}                                                                    form                    TanStack `useForm` API (grouped v2 values).
 * @property {Object}                                                                    patchMutation           `useMutation` from `usePatchAlbumSettingsV2Mutation`.
 * @property {string}                                                                    clientError
 * @property {(v: string) => void}                                                       setClientError
 * @property {import('react').MutableRefObject<Record<string, Record<string, unknown>>>} baselineRef
 * @property {import('react').MutableRefObject<string>}                                  lastServerSerializedRef
 * @property {{
 *   undo: () => void,
 *   redo: () => void,
 *   canUndo: boolean,
 *   canRedo: boolean,
 *   lastStepLabel: string,
 *   undoStepLabel: string,
 *   redoStepLabel: string,
 *   syncCheckpointFromForm: (values?: Record<string, Record<string, unknown>>) => void,
 *   adoptCheckpointFromForm: (values?: Record<string, Record<string, unknown>>) => void,
 *   stackVersion: number,
 * }} undoRedo
 */

/**
 * @param {{
 *   value: AlbumSettingsFormBundle,
 *   children?: import('react').ReactNode,
 * }} props
 */
export function AlbumSettingsFormProvider({ value, children }) {
	return (
		<AlbumSettingsFormContext.Provider value={value}>
			{children}
		</AlbumSettingsFormContext.Provider>
	);
}

/**
 * @return {AlbumSettingsFormBundle}
 */
export function useAlbumSettingsFormBundle() {
	const bundle = useContext(AlbumSettingsFormContext);
	if (!bundle) {
		throw new Error(
			'useAlbumSettingsFormBundle must be used within AlbumSettingsFormProvider'
		);
	}
	return bundle;
}
