/**
 * Write owners the gallery editor reports to the shared takeover save status.
 * A failure of one owner stays visible until a later write of that owner succeeds.
 * Settings are not an owner: they save through the editor save session
 * (`gallerySaveParts.js`). `previewItems` is the items part's own save.
 */
export const GALLERY_SAVE_OWNERS = Object.freeze({
	previewItems: 'preview-items',
	template: 'gallery-template',
	clearFocus: 'gallery-clear-focus',
	postTitle: 'post-title',
	postStatus: 'post-status',
});
