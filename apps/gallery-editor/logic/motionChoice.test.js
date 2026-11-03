/**
 * Seam: the Motion tab's Entrance and Hover menus (Motion ticket 03): which
 * options each menu lists for a gallery type and plan, which hover preset a
 * choice plays, how an edit in the hover builder moves the choice, and the
 * entrance's replay and loading effects coupling (Motion ticket 04).
 *
 * @jest-environment node
 */

import { HOVER_BUILDER_PRESETS } from '../components/hover-effect-builder/hoverBuilderPresets';
import {
	applyMotionEntranceSideEffects,
	entranceToReplay,
	getMotionChoiceOptions,
	hoverBuilderToPlay,
	hoverBuilderWithCardTreatment,
	hoverChoiceAfterBuilderEdit,
	hoverChoiceSync,
	hoverPresetToPlay,
} from './motionChoice';

const LITE = { isPro: false };
const PRO = { isPro: true };

/** The design's Hover menu, in its order. */
const DESIGN_HOVER_LABELS = [
	'None',
	'Captions only',
	'Zoom',
	'Lift',
	'Tilt',
	'Spotlight',
	'Pan',
	'Balanced reveal',
	'Center hero',
	'Caption spotlight',
	'Cinematic dark',
	'Corner tag left',
	'Corner tag right',
	'Monochrome',
	'Social strip',
	'Product card',
];

/** The design's Entrance menu, in its order. */
const DESIGN_ENTRANCE_LABELS = [
	'None',
	'Rise',
	'Develop',
	'Sweep',
	'Darkroom',
	'Flip wave',
	'Drop and develop',
	'Deal the deck',
	'Aperture',
	'Curtain',
	'Letterbox',
];

/**
 * @param {string} id Catalog hover preset id.
 * @return {Object} The `hover.builder` that preset writes.
 */
function builderOf(id) {
	return HOVER_BUILDER_PRESETS.find((preset) => preset.id === id).builder;
}

/**
 * @param {Object[]} options
 * @return {string[]} Option labels, in menu order.
 */
const labels = (options) => options.map((option) => option.label);

/**
 * A new catalog entry joins a menu without editing these seams: they check
 * the shipped entries' labels and order only.
 *
 * @param {Object[]} options
 * @param {string[]} shipped Labels of the shipped menu entries.
 * @return {string[]} The option labels that name a shipped entry, in menu order.
 */
const shippedLabels = (options, shipped) =>
	labels(options).filter((label) => shipped.includes(label));

describe('Hover menu', () => {
	it('starts with the layout recommendation, then the menu without it', () => {
		const options = getMotionChoiceOptions('hover', {
			value: 'auto',
			galleryType: 'grid',
			editor: PRO,
		});

		expect(options[0]).toEqual({
			value: 'auto',
			label: 'Zoom (recommended)',
			description:
				'Picked for this layout, changes if you switch layouts',
			disabled: false,
			pro: false,
		});
		expect(shippedLabels(options, DESIGN_HOVER_LABELS)).toEqual(
			DESIGN_HOVER_LABELS.filter((label) => label !== 'Zoom')
		);
	});

	it('does not repeat the recommended entry below it', () => {
		const options = getMotionChoiceOptions('hover', {
			value: 'auto',
			galleryType: 'polaroid',
			editor: PRO,
		});

		expect(labels(options).slice(0, 2)).toEqual([
			'None (recommended)',
			'Captions only',
		]);
	});

	it('keeps an explicit choice of the recommended entry, which stays when the layout changes', () => {
		const options = getMotionChoiceOptions('hover', {
			value: 'none',
			galleryType: 'polaroid',
			editor: PRO,
		});

		expect(labels(options).slice(0, 2)).toEqual([
			'None (recommended)',
			'None',
		]);
	});

	it('lists a stored preset the menu dropped, so it is never lost', () => {
		const options = getMotionChoiceOptions('hover', {
			value: 'portfolio-lift',
			galleryType: 'grid',
			editor: PRO,
		});

		expect(options).toContainEqual(
			expect.objectContaining({
				value: 'portfolio-lift',
				label: 'Portfolio lift',
			})
		);
		expect(labels(options)).not.toContain('Soft zoom stack');
	});

	it('shows Custom, which only the builder chooses, while it is the choice', () => {
		const custom = expect.objectContaining({
			value: 'custom',
			label: 'Custom',
			disabled: true,
		});

		expect(
			getMotionChoiceOptions('hover', {
				value: 'custom',
				galleryType: 'grid',
				editor: PRO,
			})
		).toContainEqual(custom);
		expect(
			getMotionChoiceOptions('hover', {
				value: 'auto',
				galleryType: 'grid',
				editor: PRO,
			})
		).not.toContainEqual(custom);
	});

	it('locks the Pro presets in Lite, with the PRO pill', () => {
		const cinematic = (editor) =>
			getMotionChoiceOptions('hover', {
				value: 'auto',
				galleryType: 'grid',
				editor,
			}).find((option) => option.value === 'cinematic-dark');

		expect(cinematic(LITE)).toEqual(
			expect.objectContaining({ disabled: true, pro: true })
		);
		expect(cinematic(PRO)).toEqual(
			expect.objectContaining({ disabled: false, pro: false })
		);
	});
});

describe('Entrance menu', () => {
	it('offers the recommendation, then the other entrances in design order', () => {
		const options = getMotionChoiceOptions('entrance', {
			value: 'auto',
			galleryType: 'grid',
			editor: LITE,
		});

		expect(options[0].label).toBe('Develop (recommended)');
		expect(shippedLabels(options, DESIGN_ENTRANCE_LABELS)).toEqual(
			DESIGN_ENTRANCE_LABELS.filter((label) => label !== 'Develop')
		);
	});

	it('names the recommendation of the gallery type', () => {
		expect(
			getMotionChoiceOptions('entrance', {
				value: 'auto',
				galleryType: 'polaroid',
				editor: LITE,
			})[0].label
		).toBe('Drop and develop (recommended)');
	});

	it('shows Custom for a gallery that keeps its loading effects', () => {
		expect(
			getMotionChoiceOptions('entrance', {
				value: 'custom',
				galleryType: 'grid',
				editor: LITE,
			})
		).toContainEqual(
			expect.objectContaining({ value: 'custom', label: 'Custom' })
		);
	});
});

describe('entranceToReplay', () => {
	it.each([
		['the recommendation', 'auto', 'grid', 'develop'],
		['an explicit entrance', 'deal', 'grid', 'deal'],
		['None, which plays nothing', 'none', 'grid', ''],
		['the loading effects', 'custom', 'grid', ''],
	])('replays %s', (_, choice, galleryType, expected) => {
		expect(entranceToReplay(choice, galleryType)).toBe(expected);
	});
});

describe('applyMotionEntranceSideEffects', () => {
	/**
	 * @param {string} entrance Stored `motion.entrance`.
	 * @return {Object} A form stand-in holding the entrance choice.
	 */
	function formWithEntrance(entrance) {
		const values = { 'motion.entrance': entrance };
		return {
			values,
			getFieldValue: (path) => values[path],
			setFieldValue: (path, value) => {
				values[path] = value;
			},
		};
	}

	it('makes the entrance Custom when a loading effect is edited', () => {
		const form = formWithEntrance('rise');
		applyMotionEntranceSideEffects(form, 'loadingEffects.loadedScale');
		expect(form.values['motion.entrance']).toBe('custom');
	});

	it('leaves the entrance alone for other settings', () => {
		const form = formWithEntrance('rise');
		applyMotionEntranceSideEffects(form, 'motion.speed');
		expect(form.values['motion.entrance']).toBe('rise');
	});
});

describe('hoverPresetToPlay', () => {
	it.each([
		['an explicit preset', 'cinematic-dark', 'grid', 'cinematic-dark'],
		['the recommendation for Polaroid', 'auto', 'polaroid', 'none'],
		['the recommendation for Masonry', 'auto', 'grid', 'zoom'],
		['the own effect', 'custom', 'grid', null],
	])('plays %s', (_name, choice, galleryType, expected) => {
		expect(hoverPresetToPlay(choice, galleryType)?.id ?? null).toBe(
			expected
		);
	});
});

describe('Zoom on hover', () => {
	const captions = { ...builderOf('captions'), sourcePresetId: 'captions' };

	it('projects the hover that plays: auto on Masonry zooms, whatever the builder holds', () => {
		expect(hoverBuilderToPlay('auto', captions, 'grid').cardTreatment).toBe(
			'zoom'
		);
		expect(
			hoverBuilderToPlay('custom', captions, 'grid').cardTreatment
		).toBe('none');
	});

	it('switched off under auto on Masonry, writes Captions only: the Zoom move without the zoom', () => {
		const next = hoverBuilderWithCardTreatment(
			'auto',
			{ ...captions, dimOverlay: true },
			'grid',
			'none'
		);

		expect(next).toEqual({
			...builderOf('captions'),
			dimOverlay: true,
			sourcePresetId: 'captions',
		});
		expect(hoverChoiceAfterBuilderEdit('auto', next, 'grid')).toBe(
			'captions'
		);
	});

	it('leaves a builder without a seed stamp unstamped, so a classic gallery keeps its chrome', () => {
		const unstamped = { ...builderOf('captions'), sourcePresetId: '' };

		expect(
			hoverBuilderWithCardTreatment(
				'balanced-reveal',
				unstamped,
				'grid',
				'none'
			).sourcePresetId
		).toBe('');
	});

	it('switched on over the own effect, edits the own effect', () => {
		const own = { ...builderOf('center-hero'), titleEnter: 'none' };

		expect(
			hoverBuilderWithCardTreatment('custom', own, 'grid', 'lift')
		).toEqual({ ...own, cardTreatment: 'lift' });
	});
});

describe('hoverChoiceSync', () => {
	const chosen = {
		choice: 'center-hero',
		builder: builderOf('center-hero'),
		galleryType: 'grid',
	};
	const edited = { ...builderOf('center-hero'), titleEnter: 'none' };

	it('moves the choice when only the builder changed', () => {
		expect(hoverChoiceSync(chosen, { ...chosen, builder: edited })).toBe(
			'custom'
		);
	});

	it('leaves a change that sets the choice and the builder together (a menu choice, Undo)', () => {
		expect(
			hoverChoiceSync(chosen, {
				choice: 'custom',
				builder: edited,
				galleryType: 'grid',
			})
		).toBeNull();
	});

	it('leaves changes that do not move what the builder plays', () => {
		expect(
			hoverChoiceSync(chosen, {
				...chosen,
				builder: { ...chosen.builder, dimOverlay: false },
			})
		).toBeNull();
		expect(
			hoverChoiceSync(chosen, { ...chosen, galleryType: 'polaroid' })
		).toBeNull();
	});

	it('writes nothing when the choice already describes the builder', () => {
		const auto = {
			choice: 'auto',
			builder: builderOf('center-hero'),
			galleryType: 'polaroid',
		};

		expect(
			hoverChoiceSync(auto, { ...auto, builder: builderOf('none') })
		).toBeNull();
	});
});

describe('hoverChoiceAfterBuilderEdit', () => {
	it('becomes Custom once the builder no longer plays the chosen preset', () => {
		const edited = { ...builderOf('center-hero'), titleEnter: 'none' };

		expect(hoverChoiceAfterBuilderEdit('center-hero', edited, 'grid')).toBe(
			'custom'
		);
	});

	it('keeps the recommendation while the builder plays it', () => {
		expect(
			hoverChoiceAfterBuilderEdit('auto', builderOf('none'), 'polaroid')
		).toBe('auto');
	});

	it('moves an auto choice whose recommendation is still planned, as auto plays the own effect', () => {
		expect(
			hoverChoiceAfterBuilderEdit(
				'auto',
				builderOf('center-hero'),
				'grid'
			)
		).toBe('center-hero');
		expect(
			hoverChoiceAfterBuilderEdit(
				'auto',
				{ ...builderOf('center-hero'), titleEnter: 'none' },
				'grid'
			)
		).toBe('custom');
	});

	it('names the preset a custom effect now plays', () => {
		expect(
			hoverChoiceAfterBuilderEdit(
				'custom',
				builderOf('balanced-reveal'),
				'grid'
			)
		).toBe('balanced-reveal');
	});

	it('ignores Darken on hover, which writes the builder too', () => {
		const builder = builderOf('center-hero');

		expect(
			hoverChoiceAfterBuilderEdit(
				'center-hero',
				{ ...builder, dimOverlay: !builder.dimOverlay },
				'grid'
			)
		).toBe('center-hero');
	});

	it('names a simple move for its builder at the old slots, before the text moved to the bottom (editor-qa ticket 15)', () => {
		const oldSlots = {
			title: { x: 50, y: 18 },
			caption: { x: 50, y: 50 },
			social: { x: 50, y: 82 },
		};

		expect(builderOf('zoom').slotPositions.caption.y).toBe(84);
		expect(
			hoverChoiceAfterBuilderEdit(
				'custom',
				{ ...builderOf('zoom'), slotPositions: oldSlots },
				'grid'
			)
		).toBe('zoom');
		expect(
			hoverChoiceAfterBuilderEdit(
				'custom',
				{
					...builderOf('zoom'),
					slotPositions: { ...oldSlots, title: { x: 50, y: 30 } },
				},
				'grid'
			)
		).toBe('custom');
	});
});
