/**
 * The gallery items in the editor's recovery copy (ADR 0059, explicit-save
 * ticket 07): the working catalog as the preview store holds it (rows added
 * through the item-rows route included, though never stored) and the sort
 * mode. Restore puts the catalog back as one history step, so Undo returns to
 * the catalog the editor opened with.
 *
 * @package
 */

/**
 * @typedef {Object} GalleryItemsRecoverySnapshot
 * @property {Object[]} catalog     Preview catalog (gallery items, display order).
 * @property {string}   sortingMode Working sort mode.
 */

/**
 * @typedef {Object} ItemRestoreChange
 * @property {'restore'} kind   The history change kind.
 * @property {Object[]}  before Catalog before Restore.
 * @property {Object[]}  after  Restored catalog.
 */

/**
 * @param {unknown} snapshot The items' state as the recovery copy holds it.
 * @return {GalleryItemsRecoverySnapshot|null} The snapshot, or null when it cannot be used.
 */
export function readItemsRecoverySnapshot(snapshot) {
	const catalog = snapshot?.catalog;
	const isUsable =
		Array.isArray(catalog) &&
		catalog.every((row) => row !== null && typeof row === 'object') &&
		typeof snapshot.sortingMode === 'string';
	return isUsable ? { catalog, sortingMode: snapshot.sortingMode } : null;
}

/**
 * @param {Object[]} before Catalog before Restore.
 * @param {Object[]} after  Restored catalog.
 * @return {ItemRestoreChange} The history change of a Restore.
 */
export function buildItemRestoreChange(before, after) {
	return { kind: 'restore', before, after };
}

/**
 * Undo puts the catalog from before Restore back; redo the restored one.
 *
 * @param {Object[]}                                                coreItems Current catalog (unused: Restore replaced the whole catalog).
 * @param {{ direction: 'undo'|'redo', change: ItemRestoreChange }} op
 * @return {Object[]|null} Next catalog, or null when the change is unusable.
 */
export function applyItemRestoreOp(coreItems, op) {
	const next = op.direction === 'undo' ? op.change.before : op.change.after;
	return Array.isArray(next) ? next.map((row) => ({ ...row })) : null;
}
