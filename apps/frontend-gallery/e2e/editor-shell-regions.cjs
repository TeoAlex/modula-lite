// Region pairing for the shared editor shell (gallery editor ↔ Albums editor).
//
// A region is identified by its takeover class suffix, so the same key resolves
// in the shared shell (`modula-takeover__*`) and in either editor's legacy
// vocabulary (`modula-gallery-takeover__*`, `modula-album-takeover__*`). Regions
// that already use a neutral block (`modula-settings-panel__*`) list it directly.

const TAKEOVER_PREFIXES = [
	'modula-takeover',
	'modula-gallery-takeover',
	'modula-album-takeover',
];

/**
 * @param {string} suffix       Element suffix after `__`.
 * @param {string} [descendant] Compound or descendant selector appended to each prefix.
 * @return {string} Selector list across the takeover prefixes.
 */
const takeover = (suffix, descendant = '') =>
	TAKEOVER_PREFIXES.map(
		(prefix) => `.${prefix}__${suffix}${descendant}`
	).join(', ');

/** @type {Record<string, string>} Region key → CSS selector list. */
const SHELL_REGIONS = {
	shell: takeover('shell'),
	topbar: takeover('topbar'),
	back: takeover('topbar-exit'),
	backLabel: takeover('topbar-exit-label'),
	historyColumn: takeover('topbar-history'),
	historyTrigger: takeover('topbar-history-trigger'),
	saveStatus: takeover('topbar-save-status'),
	undoRedo: takeover('topbar-undo-redo'),
	title: takeover('topbar-title'),
	titleHeading: takeover('topbar-title-heading'),
	rename: takeover('topbar-rename'),
	embedTrigger: takeover('topbar-embed-trigger'),
	statusMenu: takeover('topbar-document-status'),
	statusTrigger: takeover('topbar-document-status-trigger'),
	statusDot: takeover('topbar-document-status-dot'),
	workspace: takeover('workspace'),
	sidebar: takeover('sidebar'),
	rail: takeover('sidebar-v2-nav'),
	railItem: takeover('sidebar-v2-nav-btn'),
	railFooter: takeover('sidebar-rail-footer'),
	railHelp: takeover('sidebar-rail-footer-docs'),
	appearanceToggle: '.modula-settings-editor__appearance-toggle',
	settingsColumn: takeover('sidebar-v2-settings-column'),
	panelHeader: '.modula-settings-panel__header',
	panelTitle: '.modula-settings-panel__title',
	drillRow:
		'.modula-settings-editor__category-hub-drill-btn, .modula-settings-panel__drill-row',
	canvasColumn: takeover('canvas-column'),
	toolbar: takeover('canvas-toolbar'),
	toolbarAction: takeover('canvas-toolbar-action'),
	deviceSwitch: takeover('canvas-toolbar-viewport'),
	deviceButton: takeover('canvas-toolbar-viewport-btn'),
	addSplit: takeover('preview-add-split'),
	stage: takeover('redesign-stage'),
	frame: takeover('preview-card'),
	statusBar: takeover('status-bar'),
	statusBarFacts: takeover('status-bar-facts'),
	statusBarHistory: takeover('status-bar-history'),
};

/**
 * @param {string} suffix       Element or modifier after `.modula-<doc>-reorder-sidebar`.
 * @param {string} [descendant] Descendant selector appended to each document.
 * @return {string} Selector list for the gallery and album Sort & order panels.
 */
const reorderSidebar = (suffix, descendant = '') =>
	['gallery', 'album']
		.map((doc) => `.modula-${doc}-reorder-sidebar${suffix}${descendant}`)
		.join(', ');

/**
 * Sort & order setup step (opened from the toolbar Sort action).
 *
 * @type {Record<string, string>}
 */
const SORT_PANEL_REGIONS = {
	sortPanel: reorderSidebar(''),
	sortHeader: reorderSidebar('', ' > .modula-settings-panel__header'),
	sortScroll: reorderSidebar('__scroll'),
	sortSetupBlock: takeover('reorder-setup-block'),
	sortSetupTitle: takeover('reorder-setup-title'),
	sortSetupBody: takeover('reorder-setup-body'),
	insertControl: takeover('preview-insert'),
	insertLabel: takeover('preview-insert-label'),
	insertSegment: takeover('preview-segment'),
	insertSegmentButton: takeover('preview-segment-btn'),
	insertSegmentActive: takeover('preview-segment-btn', '.is-active'),
	sortList: takeover('reorder-setup-sort-list'),
	sortButton: takeover('reorder-setup-sort-btn'),
	sortButtonSelected: takeover('reorder-setup-sort-btn', '.is-selected'),
	sortRow: takeover('reorder-setup-sort-row'),
	sortLabel: takeover('reorder-setup-sort-label'),
	sortManualCta: takeover('reorder-setup-manual-cta'),
	sortFooter: reorderSidebar('__foot'),
};

/**
 * Sort & order manual reorder step (drag-and-drop list).
 *
 * @type {Record<string, string>}
 */
const REORDER_LIST_REGIONS = {
	reorderPanel: reorderSidebar(''),
	reorderHeader: reorderSidebar('', ' > .modula-settings-panel__header'),
	reorderBody: takeover('reorder-body'),
	reorderList: takeover('reorder-list'),
	reorderRow: takeover('reorder-row'),
	reorderHandle: takeover('reorder-handle'),
	reorderThumbWrap: takeover('reorder-thumb-wrap'),
	reorderThumb: takeover('reorder-thumb'),
	reorderMeta: takeover('reorder-meta'),
	reorderLabel: takeover('reorder-label'),
	reorderRowActions: takeover('reorder-row-actions'),
	reorderFooter: reorderSidebar('__foot--split'),
};

const STYLE_PROPERTIES = [
	'display',
	'position',
	'boxSizing',
	'paddingTop',
	'paddingRight',
	'paddingBottom',
	'paddingLeft',
	'marginTop',
	'marginRight',
	'marginBottom',
	'marginLeft',
	'borderTopWidth',
	'borderTopStyle',
	'borderTopColor',
	'borderRightWidth',
	'borderBottomWidth',
	'borderLeftWidth',
	'borderRadius',
	'backgroundColor',
	'boxShadow',
	'color',
	'fontFamily',
	'fontSize',
	'fontWeight',
	'lineHeight',
	'textAlign',
	'gap',
	'justifyContent',
	'alignItems',
	'overflow',
	'zIndex',
];

/**
 * Read geometry and computed styles for each region in the open editor.
 *
 * @param {import('@playwright/test').Page} page
 * @param {Record<string, string>}          [regions] Region key → selector list (default: the shell).
 * @return {Promise<Record<string, { rect: object, style: object } | null>>} Region key → capture, or null when the region is absent.
 */
async function captureShellRegions(page, regions = SHELL_REGIONS) {
	// Settle fonts and remove pointer hover so captures are comparable.
	await page.mouse.move(0, 0);
	await page.evaluate(() => document.fonts.ready);
	// Let running CSS transitions (hover-out, selection) settle: mid-transition
	// colors serialize as rgba() even at full opacity. Transitions are finite,
	// unlike looping animations such as spinners, so waiting on them cannot hang.
	// A cancelled transition rejects `finished` with AbortError; it is settled too.
	await page.evaluate(() =>
		Promise.all(
			document
				.getAnimations()
				.filter(
					(animation) => animation instanceof window.CSSTransition
				)
				.map((animation) => animation.finished.catch(() => null))
		)
	);
	return page.evaluate(
		({ regions: regionMap, properties }) => {
			const visible = (el) => {
				const rect = el.getBoundingClientRect();
				return rect.width > 0 && rect.height > 0;
			};
			const round = (value) => Math.round(value * 2) / 2;
			const out = {};
			for (const [key, selector] of Object.entries(regionMap)) {
				const el = Array.from(document.querySelectorAll(selector)).find(
					visible
				);
				if (!el) {
					out[key] = null;
					continue;
				}
				const rect = el.getBoundingClientRect();
				const computed = window.getComputedStyle(el);
				out[key] = {
					rect: {
						x: round(rect.x),
						y: round(rect.y),
						width: round(rect.width),
						height: round(rect.height),
					},
					style: Object.fromEntries(
						properties.map((name) => [name, computed[name]])
					),
				};
			}
			return out;
		},
		{ regions, properties: STYLE_PROPERTIES }
	);
}

/**
 * List differences between two captures for the given region keys.
 *
 * Geometry is compared with a 1px tolerance; `options.geometry` limits which
 * rect fields matter (titles and status bars legitimately differ in width when
 * their copy differs).
 *
 * @param {Record<string, any>}      expected
 * @param {Record<string, any>}      actual
 * @param {string[]}                 keys
 * @param {Object}                   [options]
 * @param {Record<string, string[]>} [options.geometry] Region key → rect fields.
 * @return {Array<{ region: string, field: string, expected: any, actual: any }>} One row per differing field.
 */
function compareShellRegions(expected, actual, keys, options = {}) {
	const differences = [];
	for (const region of keys) {
		const a = expected[region];
		const b = actual[region];
		if (!a || !b) {
			if (a !== b) {
				differences.push({
					region,
					field: 'presence',
					expected: Boolean(a),
					actual: Boolean(b),
				});
			}
			continue;
		}
		const rectFields = options.geometry?.[region] || [
			'x',
			'y',
			'width',
			'height',
		];
		for (const field of rectFields) {
			if (Math.abs(a.rect[field] - b.rect[field]) > 1) {
				differences.push({
					region,
					field: `rect.${field}`,
					expected: a.rect[field],
					actual: b.rect[field],
				});
			}
		}
		for (const field of Object.keys(a.style)) {
			if (a.style[field] !== b.style[field]) {
				differences.push({
					region,
					field: `style.${field}`,
					expected: a.style[field],
					actual: b.style[field],
				});
			}
		}
	}
	return differences;
}

module.exports = {
	SHELL_REGIONS,
	SORT_PANEL_REGIONS,
	REORDER_LIST_REGIONS,
	captureShellRegions,
	compareShellRegions,
	takeoverSelector: takeover,
};
