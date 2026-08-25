import { getModulaAlbumsEditorConfig } from '../config/modulaAlbumsEditorConfig';

const DEFAULT_ALBUM_LIST_URL = '/wp-admin/edit.php?post_type=modula-album';

/**
 * Album list admin URL from PHP bootstrap (`listUrl`).
 *
 * @param {Record<string, unknown>} [config]
 * @return {string}
 */
export function getAlbumListUrl(config = getModulaAlbumsEditorConfig()) {
	return typeof config.listUrl === 'string' && config.listUrl
		? config.listUrl
		: DEFAULT_ALBUM_LIST_URL;
}
