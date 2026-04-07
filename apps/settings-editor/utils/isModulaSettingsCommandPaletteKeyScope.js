/**
 * Whether a keydown event target sits inside UI where Modula should own Ctrl/Cmd+K
 * (takeover shell, metabox shell, or our command palette portal) — avoids conflicting
 * with WordPress core command palette (primary+K), which bails when defaultPrevented.
 *
 * @param {EventTarget | null} target
 * @return {boolean}
 */
export function isModulaSettingsCommandPaletteKeyScope(target) {
	if (!target || typeof /** @type {HTMLElement} */ (target).closest !== 'function') {
		return false;
	}
	return Boolean(
		/** @type {HTMLElement} */ (target).closest(
			'.modula-gallery-takeover__shell, .modula-settings-editor__shell, .modula-cmd-palette'
		)
	);
}
