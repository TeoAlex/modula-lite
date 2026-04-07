/**
 * Settings-editor live preview: callbacks for per-item Edit / Replace / Delete on gallery tiles.
 * Provided by apps/settings-editor; default null when absent (front / non-editor).
 *
 * @package
 */

import { createContext } from '@wordpress/element';

/**
 * @typedef {Object} GalleryPreviewAdminActionsValue
 * @property {(storeIndex: number) => void} openEditMetadata Open metadata modal.
 * @property {(storeIndex: number) => void} openFocusPoint Open focal-point (crop frame) modal.
 * @property {(storeIndex: number) => void} openReplaceMedia Open media library replace flow.
 * @property {(storeIndex: number) => void} removeItem       Delete item (preview + REST).
 * @property {(storeIndex: number) => void} [openEditContentBlock] Edit v2 content block (settings-editor).
 */

/** @type {import('react').Context<GalleryPreviewAdminActionsValue|null>} */
export const GalleryPreviewAdminActionsContext = createContext(null);
