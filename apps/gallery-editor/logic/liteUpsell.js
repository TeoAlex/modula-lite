/**
 * Lite lock presentation: the copy and link a locked setting's upsell shows,
 * and the rail categories Lite locks. Both read the existing sources (the
 * schema's `editorLightboxLiteUpsell` / `editorGalleryTypeUpsell`, the
 * `editorShowInLite` / `editorOmitControlInLite` flags, a category's
 * `requiresExtension` gate and `liteUpsell`), never a lock list of their own.
 */
import { __ } from '@wordpress/i18n';
import { appendQuery, withV3Utm } from 'gallery-shared/utils/withV3Utm';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { getGroupedPathsForHubDrillSection } from '../utils/getGroupedPathsForHubDrillSection';
import { isCategoryRuleMet } from './categoryVisibility';
import { isFieldVisible } from './fieldVisibility';
import { shouldRenderHubSection } from './hubSectionVisibility';
import { resolveOmitControlInLite, resolveProGateLock } from './proGateLock';
import { isPresentationOnlyField } from './settingsFieldDefault';
import { isFieldEntryShown } from './settingsPanelSections';

/**
 * @typedef {Object} LiteUpsell
 * @property {string} title    Upsell heading, '' when the schema has none.
 * @property {string} message  Why to upgrade.
 * @property {string} ctaLabel
 * @property {string} href     Pricing link with the v3 UTM.
 */

/**
 * @param {unknown} value
 * @return {string} The trimmed string, '' for anything else.
 */
const text = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * @param {Object} editor Editor config (`upgradeUrl`).
 * @return {string} The pricing page.
 */
function pricingBase(editor) {
	return text(editor.upgradeUrl) || 'https://wp-modula.com/pricing/';
}

/**
 * @param {Object} setting A setting's `editorLightboxLiteUpsell`, or a category's `liteUpsell`.
 * @param {Object} editor  Editor config.
 * @return {LiteUpsell|null} The upsell, or null without a message.
 */
function settingUpsell(setting, editor) {
	const message = text(setting.needsProMessage);
	if (message === '') {
		return null;
	}
	return {
		title: text(setting.title),
		message,
		ctaLabel:
			text(setting.getPremiumLabel) ||
			/* translators: primary CTA on Lite lightbox upsell */
			__('Get Premium!', 'modula-best-grid-gallery'),
		href: withV3Utm(
			text(setting.pricingUrl) ||
				appendQuery(
					pricingBase(editor),
					'utm_source=modula-lite&utm_medium=settings-editor-lightbox&utm_campaign=upsell'
				)
		),
	};
}

/**
 * The Lite upsell of a schema field: its `editorLightboxLiteUpsell` (a
 * setting) or `editorGalleryTypeUpsell` (gallery types). Pro shows the
 * extension upsells (`EditorUpsellBlurb`) instead, so there is none.
 *
 * @param {Object|null|undefined} schema Field schema.
 * @param {Object}                editor Editor config.
 * @return {LiteUpsell|null} The upsell, or null without a message or in Pro.
 */
export function resolveLiteUpsell(schema, editor) {
	if (editor.isPro || !schema || typeof schema !== 'object') {
		return null;
	}
	const setting = schema.editorLightboxLiteUpsell;
	if (setting && typeof setting === 'object') {
		return settingUpsell(setting, editor);
	}
	const galleryType = schema.editorGalleryTypeUpsell;
	const message = text(galleryType?.needsProMessage);
	if (message === '') {
		return null;
	}
	return {
		title: '',
		message,
		ctaLabel:
			/* translators: primary CTA on gallery type upsell */
			__('View plans', 'modula-best-grid-gallery'),
		href: withV3Utm(
			appendQuery(
				pricingBase(editor),
				'utm_source=modula-lite&utm_medium=settings-editor-gallery-type&utm_campaign=upsell'
			)
		),
	};
}

/**
 * @param {Object} editor Editor config.
 * @return {string} Where the expired license banner's Renew PRO goes.
 */
export function licenseRenewHref(editor) {
	return withV3Utm(
		appendQuery(
			pricingBase(editor),
			'utm_source=modula-pro&utm_medium=gallery-editor-expired-banner&utm_campaign=renew'
		)
	);
}

/**
 * @param {Object[]}                                items  Submenu or drill `items`.
 * @param {Record<string, Record<string, unknown>>} values Grouped form values.
 * @return {string[]} Paths of the fields the navigation shows, sections included.
 */
function shownFieldPaths(items, values) {
	return items.flatMap((entry) => {
		if (entry?.type === 'field') {
			return isFieldEntryShown(entry, values) ? [entry.groupedPath] : [];
		}
		if (entry?.type !== 'drill' || !shouldRenderHubSection(entry, values)) {
			return [];
		}
		return Array.isArray(entry.items)
			? shownFieldPaths(entry.items, values)
			: getGroupedPathsForHubDrillSection(entry, values);
	});
}

/**
 * A category is locked in Lite when every setting it shows there, in its hub
 * and its sections, is an upsell in place of its control (Filters, Protect,
 * Instagram, Proofing). Headings and notes do not count.
 *
 * @param {Object}                                  category Entry from `SETTINGS_EDITOR_CATEGORIES`.
 * @param {Record<string, Record<string, unknown>>} values   Grouped form values.
 * @param {Object}                                  editor   Editor config.
 * @return {Object|null} The field whose upsell stands for the category, or null when it is not locked.
 */
function findCategoryLockField(category, values, editor) {
	if (editor.isPro) {
		return null;
	}
	const items = (category.hubSections || [])
		.filter(
			(submenu) =>
				submenu?.type === 'submenu' &&
				Array.isArray(submenu.items) &&
				shouldRenderHubSection(submenu, values)
		)
		.flatMap((submenu) => submenu.items);
	const settings = shownFieldPaths(items, values)
		.map((path) => getEnrichedFieldByGroupedPath(path)?.field)
		.filter(
			(field) =>
				field &&
				!isPresentationOnlyField(field) &&
				isFieldVisible(field, values)
		);
	const locked = settings.filter((field) =>
		resolveOmitControlInLite(field.schema, editor)
	);
	if (locked.length === 0 || locked.length !== settings.length) {
		return null;
	}
	return locked[0];
}

/**
 * A category whose extension Lite lacks (Video) opens on the upsell its
 * navigation entry carries (`liteUpsell`).
 *
 * @param {Object} category Entry from `SETTINGS_EDITOR_CATEGORIES`.
 * @param {Object} editor   Editor config.
 * @return {LiteUpsell|null} The upsell, or null when the extension gate does not ask for PRO.
 */
function categoryExtensionUpsell(category, editor) {
	const slug = text(category.requiresExtension);
	const setting = category.liteUpsell;
	if (slug === '' || !setting || typeof setting !== 'object') {
		return null;
	}
	const { reason } = resolveProGateLock(
		{ kind: 'requiresExtension', extensionSlug: slug },
		editor
	);
	return reason === 'needs_pro' ? settingUpsell(setting, editor) : null;
}

/**
 * @typedef {Object} CategoryLiteLock
 * @property {LiteUpsell} upsell  The tab card.
 * @property {string[]}   anchors Settings the card stands for, where Setting search lands.
 */

/**
 * How Lite locks a rail category: behind the extension it needs (Video), or
 * because every setting it shows is an upsell (Filters, Protect, Instagram,
 * Proofing). A category its `visibleWhen` rule hides is never locked.
 *
 * @param {Object}                                  category Entry from `SETTINGS_EDITOR_CATEGORIES`.
 * @param {Record<string, Record<string, unknown>>} values   Grouped form values.
 * @param {Object}                                  editor   Editor config.
 * @return {CategoryLiteLock|null} The lock, or null when the category is not locked.
 */
export function resolveCategoryLiteLock(category, values, editor) {
	if (!isCategoryRuleMet(category, values)) {
		return null;
	}
	const extensionUpsell = categoryExtensionUpsell(category, editor);
	if (extensionUpsell) {
		return { upsell: extensionUpsell, anchors: [] };
	}
	const field = findCategoryLockField(category, values, editor);
	const upsell = field ? resolveLiteUpsell(field.schema, editor) : null;
	return upsell ? { upsell, anchors: [field.groupedPath] } : null;
}
