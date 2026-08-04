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
 * @property {(storeIndex: number) => void} removeItem       Open delete confirmation, then remove item (preview + REST).
 * @property {(storeIndex: number) => void} [toggleGridItemLock] Toggle custom-grid RGL static lock (gridLocked).
 * @property {(storeIndex: number) => void} [openEditContentBlock] Edit v2 content block (settings-editor).
 * @property {(storeIndex: number) => void} [moveItemToPreviousPage] Move item to previous numbered preview page.
 * @property {(storeIndex: number) => void} [moveItemToNextPage] Move item to next numbered preview page.
 * @property {() => void} [schedulePersistPreviewItems] Debounced persist of preview item rows (e.g. custom grid drag/resize).
 */

/** @type {import('react').Context<GalleryPreviewAdminActionsValue|null>} */
export const GalleryPreviewAdminActionsContext = createContext(null);
