/**
 * Derive react-easy-crop `aspect` hints from gallery settings (v2 grouped form values).
 * Only layouts with a single, well-defined cell aspect should suggest a lock.
 *
 * @param {Object|null|undefined} groupedSettings - `general`, `layout`, etc.
 * @return {{
 *   suggestedAspect: number|null,
 *   canLockToLayout: boolean,
 *   layoutHint: string|null,
 *   showMatchLayoutToggle: boolean
 * }}
 */
export function getFocusModalCropHints(groupedSettings) {
	const none = {
		suggestedAspect: null,
		canLockToLayout: false,
		layoutHint: null,
		showMatchLayoutToggle: false,
	};

	if (!groupedSettings || typeof groupedSettings !== 'object') {
		return { ...none };
	}

	const type =
		groupedSettings.general?.type &&
		typeof groupedSettings.general.type === 'string'
			? groupedSettings.general.type
			: '';

	/**
	 * Uniform grid: cells share CSS `aspect-ratio` (default 1/1 in index.scss).
	 * Fixed cell height mode is currently driven by URL (`modula_uniform_mode=fixed`),
	 * not persisted in v2; until it is, editor preview matches square cells.
	 */
	/** Only uniform-grid has one shared cell aspect today — show “Match tile shape” there. */
	if (type === 'uniform-grid') {
		return {
			suggestedAspect: 1,
			canLockToLayout: true,
			layoutHint: '1:1',
			showMatchLayoutToggle: true,
		};
	}

	// Future: enable showMatchLayoutToggle when a single viewport AR is known (e.g. some slider/story configs).
	return { ...none };
}

export const FOCUS_MATCH_LAYOUT_SESSION_KEY = 'modula-focus-match-layout';
