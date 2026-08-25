import { useMemo } from '@wordpress/element';
import { getModulaAlbumsEditorConfig } from '../config/modulaAlbumsEditorConfig';

/**
 * Snapshot of PHP-localized albums editor bootstrap. Stable for the component lifetime
 * (matches WP admin: object is fixed once the script runs).
 *
 * @return {Record<string, unknown>} Localized bootstrap from PHP (`window.modulaAlbumsEditor`).
 */
export function useModulaAlbumsEditorConfig() {
	return useMemo(() => getModulaAlbumsEditorConfig(), []);
}
