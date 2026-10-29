/**
 * Seam: grouped field write — coerce, set, and field couplings in one place.
 *
 * @package
 */

jest.mock('gallery-shared/preview', () => {
	/**
	 * Test stand-in for layout policy: known clamp and story/polaroid literals.
	 *
	 * @param {Record<string, unknown>|null|undefined} grouped
	 */
	function getLayoutPolicy(grouped) {
		const type = grouped?.general?.type || '';
		const withoutChrome = type === 'story';
		return {
			type,
			capabilities: {
				filters: !withoutChrome,
				pagination: !withoutChrome,
			},
			derived: {
				polaroidShadowSize: 10,
				polaroidShadowColor: 'rgba(0, 0, 0, 0.14)',
			},
			clampWidth(raw) {
				if (raw === undefined || raw === null) {
					return raw;
				}
				const s = String(raw).trim();
				if (!s || s.charAt(s.length - 1) !== '%') {
					return raw;
				}
				const num = parseFloat(s.slice(0, -1).trim());
				if (!Number.isFinite(num) || num <= 100) {
					return raw;
				}
				return '100%';
			},
		};
	}
	return { getLayoutPolicy };
});

import {
	HOVER_BUILDER_PRESETS,
	applyHoverPreset,
} from '../components/hover-effect-builder/hoverBuilderPresets';
import { applyGalleryTypeSideEffects } from './applyGalleryTypeSideEffects';
import {
	applyGroupedFieldWrite,
	resetGroupedFieldWrite,
} from './groupedFieldWrite';

/**
 * Minimal form stand-in for TanStack Form field writes.
 *
 * @param {Record<string, unknown>} initial
 */
function createForm(initial) {
	const values = structuredClone(initial);

	/**
	 * @param {string} path
	 * @return {unknown}
	 */
	function getAt(path) {
		const parts = String(path).split('.');
		let cur = values;
		for (const part of parts) {
			if (cur === undefined || cur === null || typeof cur !== 'object') {
				return undefined;
			}
			cur = cur[part];
		}
		return cur;
	}

	/**
	 * @param {string}  path
	 * @param {unknown} value
	 */
	function setAt(path, value) {
		const parts = String(path).split('.');
		let cur = values;
		for (let i = 0; i < parts.length - 1; i++) {
			const part = parts[i];
			if (
				cur[part] === undefined ||
				cur[part] === null ||
				typeof cur[part] !== 'object'
			) {
				cur[part] = {};
			}
			cur = cur[part];
		}
		cur[parts[parts.length - 1]] = value;
	}

	return {
		state: { values },
		setFieldValue(path, value) {
			setAt(path, value);
		},
		getFieldValue(path) {
			return getAt(path);
		},
	};
}

describe('applyGroupedFieldWrite', () => {
	it('seeds captions below-image defaults when placement switches', () => {
		const form = createForm({
			captions: { contentPlacement: 'overlay' },
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'captions.contentPlacement',
			groupedPath: 'captions.contentPlacement',
			value: 'below-image',
		});

		expect(form.state.values.captions.contentPlacement).toBe('below-image');
		expect(form.state.values.captions.belowImageAlignment).toBe('left');
		expect(form.state.values.captions.belowImageSpacing).toBe(8);
		expect(form.state.values.captions.belowImagePadding).toBe(0);
	});

	it('raises proofing max when min is written above a finite max', () => {
		const form = createForm({
			proofing: { minSelection: 1, maxSelection: 3 },
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'proofing.minSelection',
			groupedPath: 'proofing.minSelection',
			value: 5,
		});

		expect(form.state.values.proofing.minSelection).toBe(5);
		expect(form.state.values.proofing.maxSelection).toBe(5);
	});

	it('lowers proofing min when max is written below min', () => {
		const form = createForm({
			proofing: { minSelection: 5, maxSelection: 8 },
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'proofing.maxSelection',
			groupedPath: 'proofing.maxSelection',
			value: 2,
		});

		expect(form.state.values.proofing.maxSelection).toBe(2);
		expect(form.state.values.proofing.minSelection).toBe(2);
	});

	it('resets loading scale numeric when enableScale turns off', () => {
		const form = createForm({
			loadingEffects: { enableScale: true, loadedScale: 140 },
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'loadingEffects.enableScale',
			groupedPath: 'loadingEffects.enableScale',
			value: false,
		});

		expect(form.state.values.loadingEffects.enableScale).toBe(false);
		expect(form.state.values.loadingEffects.loadedScale).toBe(100);
	});

	it('leaves Enable sharing alone when a network toggle is written', () => {
		const form = createForm({
			social: {
				enableSocial: false,
				enableTwitter: false,
				enableFacebook: false,
			},
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'social.enableTwitter',
			groupedPath: 'social.enableTwitter',
			value: true,
		});

		expect(form.state.values.social.enableTwitter).toBe(true);
		expect(form.state.values.social.enableSocial).toBe(false);
	});

	it('selects the default networks when sharing turns on with none chosen', () => {
		const form = createForm({
			social: {
				enableSocial: false,
				enableTwitter: false,
				enableFacebook: false,
				enableWhatsapp: false,
				enableLinkedin: false,
				enablePinterest: false,
				enableEmail: false,
			},
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'social.enableSocial',
			groupedPath: 'social.enableSocial',
			value: true,
		});

		expect(form.state.values.social).toEqual({
			enableSocial: true,
			enableTwitter: true,
			enableFacebook: true,
			enableWhatsapp: true,
			enableLinkedin: false,
			enablePinterest: true,
			enableEmail: true,
		});
	});

	it('keeps the chosen networks when sharing turns on or off', () => {
		const form = createForm({
			social: {
				enableSocial: true,
				enableTwitter: false,
				enableLinkedin: true,
			},
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'social.enableSocial',
			groupedPath: 'social.enableSocial',
			value: false,
		});
		expect(form.state.values.social).toEqual({
			enableSocial: false,
			enableTwitter: false,
			enableLinkedin: true,
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'social.enableSocial',
			groupedPath: 'social.enableSocial',
			value: true,
		});
		expect(form.state.values.social).toEqual({
			enableSocial: true,
			enableTwitter: false,
			enableLinkedin: true,
		});
	});

	it('clamps width percent before set for any gallery type; leaves px alone', () => {
		const form = createForm({
			general: { type: 'grid', width: '80%', title: 'Show' },
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'general.width',
			groupedPath: 'general.width',
			value: '130%',
		});
		expect(form.state.values.general.width).toBe('100%');

		applyGroupedFieldWrite(form, {
			fieldName: 'general.width',
			groupedPath: 'general.width',
			value: '150px',
		});
		expect(form.state.values.general.width).toBe('150px');

		applyGroupedFieldWrite(form, {
			fieldName: 'general.title',
			groupedPath: 'general.title',
			value: '130%',
		});
		expect(form.state.values.general.title).toBe('130%');

		form.state.values.general.type = 'custom-grid';
		applyGroupedFieldWrite(form, {
			fieldName: 'general.width',
			groupedPath: 'general.width',
			value: '140%',
		});
		expect(form.state.values.general.width).toBe('100%');
	});
});

describe('Slider Show title and caption writes', () => {
	/**
	 * @param {Record<string, unknown>} captions
	 */
	function turnImageInfoOn(captions) {
		const form = createForm({
			general: { type: 'slider' },
			slider: { imageInfo: false },
			captions,
		});
		applyGroupedFieldWrite(form, {
			fieldName: 'slider.imageInfo',
			groupedPath: 'slider.imageInfo',
			value: true,
		});
		return form.state.values;
	}

	it('turns Show image title on when title and caption are both hidden', () => {
		const values = turnImageInfoOn({
			hideTitle: true,
			hideDescription: true,
		});
		expect(values.slider.imageInfo).toBe(true);
		expect(values.captions.hideTitle).toBe(false);
		expect(values.captions.hideDescription).toBe(true);
	});

	it('reads missing toggles as their defaults (title hidden, caption shown)', () => {
		expect(turnImageInfoOn({}).captions.hideTitle).toBeUndefined();
		expect(
			turnImageInfoOn({ hideDescription: '1' }).captions.hideTitle
		).toBe(false);
	});

	it('leaves the toggles alone when one of them is already on', () => {
		expect(
			turnImageInfoOn({ hideTitle: true, hideDescription: false })
				.captions
		).toEqual({ hideTitle: true, hideDescription: false });
		expect(
			turnImageInfoOn({ hideTitle: false, hideDescription: true })
				.captions
		).toEqual({ hideTitle: false, hideDescription: true });
	});

	it('leaves the toggles alone when Show title and caption turns off', () => {
		const form = createForm({
			general: { type: 'slider' },
			slider: { imageInfo: true },
			captions: { hideTitle: true, hideDescription: true },
		});
		applyGroupedFieldWrite(form, {
			fieldName: 'slider.imageInfo',
			groupedPath: 'slider.imageInfo',
			value: false,
		});
		expect(form.state.values.captions.hideTitle).toBe(true);
	});
});

describe('applyGalleryTypeSideEffects', () => {
	it('turns pagination off when switching to a type without pagination', () => {
		const form = createForm({
			general: { type: 'grid', width: '80%' },
			pagination: { enablePagination: true },
			filters: { filters: [''] },
		});

		applyGalleryTypeSideEffects(form, 'grid', 'story');

		expect(form.state.values.pagination.enablePagination).toBe(false);
	});

	it('clears named filters when switching to a type without filters', () => {
		const form = createForm({
			general: { type: 'grid' },
			pagination: { enablePagination: false },
			filters: { filters: ['weddings'] },
		});

		applyGalleryTypeSideEffects(form, 'grid', 'story');

		expect(form.state.values.filters.filters).toEqual(['']);
	});

	it('applies polaroid shadow defaults when switching to polaroid', () => {
		const form = createForm({
			general: { type: 'grid' },
			style: { shadowSize: 0, shadowColor: '#ffffff' },
			polaroid: { uniformSize: false, uniformColumns: 1 },
		});

		applyGalleryTypeSideEffects(form, 'grid', 'polaroid');

		expect(form.state.values.style.shadowSize).toBe(10);
		expect(form.state.values.style.shadowColor).toBe('rgba(0, 0, 0, 0.14)');
		expect(form.state.values.polaroid.uniformSize).toBe(true);
		expect(form.state.values.polaroid.uniformColumns).toBe(3);
	});

	it('clamps grid width percent when switching to grid', () => {
		const form = createForm({
			general: { type: 'creative-gallery', width: '130%' },
		});

		applyGalleryTypeSideEffects(form, 'creative-gallery', 'grid');

		expect(form.state.values.general.width).toBe('100%');
	});
});

describe('resetGroupedFieldWrite', () => {
	it('restores schema default then runs couplings', () => {
		const form = createForm({
			captions: {
				contentPlacement: 'overlay',
				belowImageAlignment: 'center',
			},
		});

		resetGroupedFieldWrite(
			form,
			'captions.contentPlacement',
			{ type: 'string', default: 'below-image' },
			'captions.contentPlacement'
		);

		expect(form.state.values.captions.contentPlacement).toBe('below-image');
		expect(form.state.values.captions.belowImageAlignment).toBe('center');
		expect(form.state.values.captions.belowImageSpacing).toBe(8);
		expect(form.state.values.captions.belowImagePadding).toBe(0);
	});

	it('writes schema default without masonry width coerce', () => {
		const form = createForm({
			general: { type: 'grid', width: '80%' },
		});

		resetGroupedFieldWrite(
			form,
			'general.width',
			{ type: 'string', default: '130%' },
			'general.width'
		);

		expect(form.state.values.general.width).toBe('130%');
	});
});

describe('Motion Hover menu writes', () => {
	/**
	 * @param {string} id Catalog hover preset id.
	 * @return {Object} The `HOVER_BUILDER_PRESETS` entry.
	 */
	const presetOf = (id) =>
		HOVER_BUILDER_PRESETS.find((preset) => preset.id === id);
	const ownEffect = {
		...presetOf('center-hero').builder,
		titleEnter: 'none',
		sourcePresetId: 'center-hero',
	};

	it('plays the chosen preset through the hover builder', () => {
		const form = createForm({
			general: { type: 'grid' },
			motion: { hover: 'auto' },
			hover: { builder: ownEffect, dimOverlay: false },
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'motion.hover',
			groupedPath: 'motion.hover',
			value: 'cinematic-dark',
		});

		const preset = presetOf('cinematic-dark');
		expect(form.state.values.motion.hover).toBe('cinematic-dark');
		expect(form.state.values.hover.builder).toEqual(
			applyHoverPreset(ownEffect, preset)
		);
		expect(form.state.values.hover.dimOverlay).toBe(
			Boolean(preset.builder.dimOverlay)
		);
		expect(form.state.values.hover.hoverColor).toBe(
			preset.hover.hoverColor
		);
		expect(form.state.values.hover.hoverOpacity).toBe(
			preset.hover.hoverOpacity
		);
	});

	it('writes the recommended simple move for auto', () => {
		const form = createForm({
			general: { type: 'grid' },
			motion: { hover: 'custom' },
			hover: { builder: ownEffect },
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'motion.hover',
			groupedPath: 'motion.hover',
			value: 'auto',
		});

		expect(form.state.values.motion.hover).toBe('auto');
		expect(form.state.values.hover.builder).toEqual(
			expect.objectContaining({
				cardTreatment: 'zoom',
				sourcePresetId: 'zoom',
			})
		);
	});

	it('leaves a builder that already plays the choice, with its Darken on hover', () => {
		const builder = {
			...presetOf('center-hero').builder,
			dimOverlay: false,
		};
		const form = createForm({
			general: { type: 'grid' },
			motion: { hover: 'custom' },
			hover: { builder, dimOverlay: false },
		});

		applyGroupedFieldWrite(form, {
			fieldName: 'motion.hover',
			groupedPath: 'motion.hover',
			value: 'center-hero',
		});

		expect(form.state.values.hover.builder).toEqual(builder);
		expect(form.state.values.hover.dimOverlay).toBe(false);
	});

	it('plays the recommendation again on reset', () => {
		const form = createForm({
			general: { type: 'polaroid' },
			motion: { hover: 'cinematic-dark' },
			hover: { builder: presetOf('cinematic-dark').builder },
		});

		resetGroupedFieldWrite(
			form,
			'motion.hover',
			{ type: 'string', default: 'auto' },
			'motion.hover'
		);

		expect(form.state.values.motion.hover).toBe('auto');
		expect(form.state.values.hover.builder.sourcePresetId).toBe('none');
	});
});
