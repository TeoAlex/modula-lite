import { createContext, useContext } from '@wordpress/element';

const GallerySettingsFormContext = createContext(null);

/**
 * @param {{ form: object, patchMutation: object, clientError: string }} props
 */
export function GallerySettingsFormProvider({ value, children }) {
	return (
		<GallerySettingsFormContext.Provider value={value}>
			{children}
		</GallerySettingsFormContext.Provider>
	);
}

export function useGallerySettingsFormBundle() {
	const bundle = useContext(GallerySettingsFormContext);
	if (!bundle) {
		throw new Error(
			'useGallerySettingsFormBundle must be used within GallerySettingsFormProvider'
		);
	}
	return bundle;
}
