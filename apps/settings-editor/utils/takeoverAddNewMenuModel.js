/**
 * “Add new” media menu rows for metabox (legacy DOM targets) vs takeover (React flows).
 */
import { __ } from '@wordpress/i18n';
import {
	archive,
	blockDefault,
	box,
	cloudUpload,
	gallery,
	loop,
	media,
	share,
	video,
} from '@wordpress/icons';
import { gateLockHint, resolveProGateLock } from '../logic/proGateLock';
import { firstPresentDomSelector as firstPresent } from './firstPresentDomSelector';
import { getModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';

const EXT_VIDEO = 'modula-video';
const EXT_CONTENT_GALLERIES = 'modula-content-galleries';
const EXT_INSTAGRAM = 'modula-instagram';

export function getAddNewMenuDefinition() {
	return [
		{
			id: 'upload',
			label: __('Upload', 'modula-best-grid-gallery'),
			icon: cloudUpload,
			selectors: ['#modula-uploader-browser'],
		},
		{
			id: 'library',
			label: __('From Library', 'modula-best-grid-gallery'),
			icon: media,
			selectors: ['#modula-wp-gallery'],
		},
		{
			id: 'content-block',
			label: __('Content block', 'modula-best-grid-gallery'),
			icon: blockDefault,
			reactFlow: 'content-block',
		},
		{
			id: 'video',
			label: __('Video', 'modula-best-grid-gallery'),
			icon: video,
			extensionSlug: EXT_VIDEO,
			selectors: ['#modula-video-insert-template'],
			fallbackSelectors: ['#modula-video-upsell'],
		},
		{
			id: 'playlist',
			label: __('Video Playlist', 'modula-best-grid-gallery'),
			icon: loop,
			extensionSlug: EXT_VIDEO,
			selectors: ['#modula-playlist-insert-template'],
			fallbackSelectors: ['#modula-video-playlist-upsell'],
		},
		{
			id: 'content-galleries',
			label: __('Content Galleries', 'modula-best-grid-gallery'),
			icon: gallery,
			extensionSlug: EXT_CONTENT_GALLERIES,
			selectors: ['#modula-content-galleries'],
			fallbackSelectors: ['#modula-content-galleries-upsell'],
		},
		{
			id: 'instagram',
			label: __('Connect Instagram', 'modula-best-grid-gallery'),
			icon: share,
			extensionSlug: EXT_INSTAGRAM,
			selectors: [
				'#modula-instagram-connector',
				'.modula-not-connected a',
			],
			fallbackSelectors: ['#modula-instagram-upsell'],
		},
		{
			id: 'folder',
			label: __('From Folder', 'modula-best-grid-gallery'),
			icon: box,
			requiresProOnly: true,
			reactFlow: 'folder',
			selectors: ['#modula-uploader-folder-browser'],
		},
		{
			id: 'zip',
			label: __('From ZIP', 'modula-best-grid-gallery'),
			icon: archive,
			requiresProOnly: true,
			reactFlow: 'zip',
			selectors: ['#modula-upload-zip-browser'],
		},
	];
}

/**
 * Takeover add-media menu: no legacy `#modula-*` selectors (avoids clashing with scripts that bind
 * to those nodes when the classic metabox is present elsewhere).
 *
 * Rows with `takeoverPlaceholder`: same Pro / extension gating as the classic menu (`resolveProGateLock`);
 * when allowed, click closes the menu only (React wiring TBD).
 *
 * @return {Array<object>} Takeover add-media menu row descriptors (no legacy selectors).
 */
export function getTakeoverAddNewMenuDefinition() {
	return [
		{
			id: 'upload',
			label: __('Upload', 'modula-best-grid-gallery'),
			icon: cloudUpload,
		},
		{
			id: 'library',
			label: __('From Library', 'modula-best-grid-gallery'),
			icon: media,
		},
		{
			id: 'content-block',
			label: __('Content block', 'modula-best-grid-gallery'),
			icon: blockDefault,
			reactFlow: 'content-block',
		},
		{
			id: 'video',
			label: __('Video', 'modula-best-grid-gallery'),
			icon: video,
			extensionSlug: EXT_VIDEO,
			takeoverPlaceholder: true,
		},
		{
			id: 'content-galleries',
			label: __('Content Galleries', 'modula-best-grid-gallery'),
			icon: gallery,
			extensionSlug: EXT_CONTENT_GALLERIES,
			takeoverPlaceholder: true,
		},
		{
			id: 'instagram',
			label: __('Connect Instagram', 'modula-best-grid-gallery'),
			icon: share,
			extensionSlug: EXT_INSTAGRAM,
			takeoverPlaceholder: true,
		},
		{
			id: 'folder',
			label: __('From Folder', 'modula-best-grid-gallery'),
			icon: box,
			requiresProOnly: true,
			reactFlow: 'folder',
		},
		{
			id: 'zip',
			label: __('From ZIP', 'modula-best-grid-gallery'),
			icon: archive,
			requiresProOnly: true,
			reactFlow: 'zip',
		},
	];
}

/**
 * @param {ReturnType<typeof getAddNewMenuDefinition>[number] | ReturnType<typeof getTakeoverAddNewMenuDefinition>[number]} row
 * @param {Record<string, unknown>}                                                                                         editor
 * @return {boolean} Whether the row can be activated in the current editor context.
 */
export function getAddNewRowActionable(row, editor) {
	if (editor.takeover && row.reactFlow === 'content-block') {
		return Number(editor.galleryId) > 0;
	}
	if (editor.takeover && row.reactFlow) {
		if (!editor.isPro) {
			return false;
		}
		if (row.reactFlow === 'folder') {
			return Boolean(editor.folderBrowseRoot);
		}
		if (row.reactFlow === 'zip') {
			return Boolean(
				typeof window !== 'undefined' &&
					window.wp?.Uploader &&
					window.jQuery
			);
		}
	}
	if (editor.takeover && row.id === 'upload') {
		return Number(editor.galleryId) > 0;
	}
	if (editor.takeover && row.id === 'library') {
		return (
			Number(editor.galleryId) > 0 &&
			typeof window !== 'undefined' &&
			Boolean(window.wp?.media)
		);
	}
	if (editor.takeover && row.takeoverPlaceholder) {
		const slug = row.extensionSlug;
		if (!slug) {
			return false;
		}
		const { allowed } = resolveProGateLock(
			{ kind: 'requiresExtension', extensionSlug: slug },
			editor
		);
		return allowed;
	}
	if (editor.takeover) {
		return false;
	}
	const pro = Boolean(editor.isPro);
	const allSelectors = [
		...(row.selectors || []),
		...(row.fallbackSelectors || []),
	];
	if (row.requiresProOnly) {
		if (!pro) {
			return false;
		}
		return firstPresent(row.selectors) !== null;
	}
	if (row.extensionSlug) {
		const { allowed } = resolveProGateLock(
			{ kind: 'requiresExtension', extensionSlug: row.extensionSlug },
			editor
		);
		if (allowed) {
			return firstPresent(row.selectors) !== null;
		}
		return firstPresent(allSelectors) !== null;
	}
	return firstPresent(row.selectors) !== null;
}

/**
 * @param {'needs_pro'|'needs_plan_upgrade'|'needs_enable'|undefined} reason
 */
function addNewMenuBadgeDisplay(reason) {
	switch (reason) {
		case 'needs_pro':
			return {
				text: __('Pro', 'modula-best-grid-gallery'),
				variant: 'pro',
			};
		case 'needs_plan_upgrade':
			return {
				text: __('Upgrade plan', 'modula-best-grid-gallery'),
				variant: 'plan',
			};
		case 'needs_enable':
			return {
				text: __('Enable extension', 'modula-best-grid-gallery'),
				variant: 'extension',
			};
		default:
			return { text: '…', variant: 'muted' };
	}
}

/**
 * @param {ReturnType<typeof getAddNewMenuDefinition>[number] | ReturnType<typeof getTakeoverAddNewMenuDefinition>[number]} row
 * @param {Record<string, unknown>}                                                                                         editor
 * @return {{ text: string, variant: 'pro'|'plan'|'extension'|'muted', hint: string } | null} Disabled-state badge, or null if none.
 */
export function getAddNewRowDisabledBadge(row, editor) {
	if (getAddNewRowActionable(row, editor)) {
		return null;
	}
	if (editor.takeover && row.reactFlow === 'content-block') {
		if (!Number(editor.galleryId)) {
			return {
				text: __('Unavailable', 'modula-best-grid-gallery'),
				variant: 'muted',
				hint: __(
					'Save the gallery before adding a content block.',
					'modula-best-grid-gallery'
				),
			};
		}
		return null;
	}
	const pro = Boolean(editor.isPro);
	if (editor.takeover && row.reactFlow === 'folder' && pro) {
		if (!editor.folderBrowseRoot) {
			return {
				text: __('Unavailable', 'modula-best-grid-gallery'),
				variant: 'muted',
				hint: __(
					'The server uploads directory could not be resolved.',
					'modula-best-grid-gallery'
				),
			};
		}
	}
	if (
		editor.takeover &&
		row.reactFlow === 'zip' &&
		pro &&
		!(typeof window !== 'undefined' && window.wp?.Uploader && window.jQuery)
	) {
		return {
			text: __('Unavailable', 'modula-best-grid-gallery'),
			variant: 'muted',
			hint: __(
				'WordPress media uploader is not available on this screen.',
				'modula-best-grid-gallery'
			),
		};
	}
	if (editor.takeover && row.id === 'upload') {
		if (!Number(editor.galleryId)) {
			return {
				text: __('Unavailable', 'modula-best-grid-gallery'),
				variant: 'muted',
				hint: __(
					'Save the gallery before uploading images.',
					'modula-best-grid-gallery'
				),
			};
		}
	}
	if (editor.takeover && row.id === 'library') {
		if (!Number(editor.galleryId)) {
			return {
				text: __('Unavailable', 'modula-best-grid-gallery'),
				variant: 'muted',
				hint: __(
					'Save the gallery before adding images from the library.',
					'modula-best-grid-gallery'
				),
			};
		}
		if (!(typeof window !== 'undefined' && window.wp?.media)) {
			return {
				text: __('Unavailable', 'modula-best-grid-gallery'),
				variant: 'muted',
				hint: __(
					'WordPress media library is not available on this screen.',
					'modula-best-grid-gallery'
				),
			};
		}
	}
	if (editor.takeover && row.takeoverPlaceholder && row.extensionSlug) {
		const { allowed, reason } = resolveProGateLock(
			{ kind: 'requiresExtension', extensionSlug: row.extensionSlug },
			editor
		);
		if (allowed || !reason) {
			return null;
		}
		const d = addNewMenuBadgeDisplay(reason);
		return {
			text: d.text,
			variant: d.variant,
			hint: gateLockHint(reason),
		};
	}
	if (editor.takeover) {
		if (row.requiresProOnly && !pro) {
			const d = addNewMenuBadgeDisplay('needs_pro');
			return {
				text: d.text,
				variant: d.variant,
				hint: gateLockHint('needs_pro'),
			};
		}
		return null;
	}
	if (row.requiresProOnly && !pro) {
		const d = addNewMenuBadgeDisplay('needs_pro');
		return {
			text: d.text,
			variant: d.variant,
			hint: gateLockHint('needs_pro'),
		};
	}
	if (row.requiresProOnly && pro && !firstPresent(row.selectors)) {
		return null;
	}
	if (row.extensionSlug) {
		const { allowed, reason } = resolveProGateLock(
			{ kind: 'requiresExtension', extensionSlug: row.extensionSlug },
			editor
		);
		if (allowed) {
			return null;
		}
		const allSelectors = [
			...(row.selectors || []),
			...(row.fallbackSelectors || []),
		];
		if (firstPresent(allSelectors)) {
			return null;
		}
		if (!reason) {
			return null;
		}
		const d = addNewMenuBadgeDisplay(reason);
		return {
			text: d.text,
			variant: d.variant,
			hint: gateLockHint(reason),
		};
	}
	return null;
}

/**
 * @param {ReturnType<typeof getAddNewMenuDefinition>[number]} row
 */
export function triggerAddNewRow(row) {
	const editor = getModulaSettingsEditorConfig();
	const allSelectors = [
		...(row.selectors || []),
		...(row.fallbackSelectors || []),
	];
	let target = null;
	if (row.requiresProOnly) {
		if (!editor.isPro) {
			return;
		}
		target = firstPresent(row.selectors);
	} else if (row.extensionSlug) {
		const { allowed } = resolveProGateLock(
			{ kind: 'requiresExtension', extensionSlug: row.extensionSlug },
			editor
		);
		if (allowed) {
			target = firstPresent(row.selectors);
		}
		if (!target) {
			target = firstPresent(allSelectors);
		}
	} else {
		target = firstPresent(row.selectors);
	}
	target?.click();
}
