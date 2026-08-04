import { __, sprintf } from '@wordpress/i18n';
import { RangeControl, SelectControl } from '@wordpress/components';
import { FieldValidationError } from '../form-field-auxiliary/shared';

const CARD_OPTIONS = [
	{ value: 'none', label: __('None', 'modula-best-grid-gallery') },
	{ value: 'zoom', label: __('Zoom image', 'modula-best-grid-gallery') },
	{ value: 'grayscale', label: __('Grayscale', 'modula-best-grid-gallery') },
	{ value: 'lift', label: __('Lift', 'modula-best-grid-gallery') },
];

const GRAPHIC_OPTIONS = [
	{ value: 'none', label: __('None', 'modula-best-grid-gallery') },
	{ value: 'frame', label: __('Frame', 'modula-best-grid-gallery') },
	{ value: 'diamond', label: __('Diamond', 'modula-best-grid-gallery') },
];

const GRAPHIC_VISIBILITY_OPTIONS = [
	{
		value: 'on-hover',
		label: __('Show on hover', 'modula-best-grid-gallery'),
	},
	{
		value: 'always',
		label: __('Always visible', 'modula-best-grid-gallery'),
	},
];

const ENTER_OPTIONS = [
	{ value: 'none', label: __('None', 'modula-best-grid-gallery') },
	{ value: 'fade', label: __('Fade in', 'modula-best-grid-gallery') },
	{ value: 'slide-up', label: __('Slide up', 'modula-best-grid-gallery') },
	{
		value: 'slide-down',
		label: __('Slide down', 'modula-best-grid-gallery'),
	},
	{
		value: 'slide-left',
		label: __('Slide left', 'modula-best-grid-gallery'),
	},
	{
		value: 'slide-right',
		label: __('Slide right', 'modula-best-grid-gallery'),
	},
	{ value: 'blur-in', label: __('Blur in', 'modula-best-grid-gallery') },
	{ value: 'scale', label: __('Scale in', 'modula-best-grid-gallery') },
];

const EXIT_OPTIONS = [
	{ value: 'none', label: __('None', 'modula-best-grid-gallery') },
	{ value: 'fade', label: __('Fade out', 'modula-best-grid-gallery') },
	{
		value: 'slide-up',
		label: __('Slide out up', 'modula-best-grid-gallery'),
	},
	{
		value: 'slide-down',
		label: __('Slide out down', 'modula-best-grid-gallery'),
	},
	{
		value: 'slide-left',
		label: __('Slide out left', 'modula-best-grid-gallery'),
	},
	{
		value: 'slide-right',
		label: __('Slide out right', 'modula-best-grid-gallery'),
	},
	{ value: 'blur-in', label: __('Blur out', 'modula-best-grid-gallery') },
	{ value: 'scale', label: __('Scale out', 'modula-best-grid-gallery') },
];

const VISIBILITY_OPTIONS = [
	{
		value: 'on-hover',
		label: __('Show on hover', 'modula-best-grid-gallery'),
	},
	{
		value: 'always',
		label: __('Always visible', 'modula-best-grid-gallery'),
	},
	{
		value: 'hide-on-hover',
		label: __('Hide on hover', 'modula-best-grid-gallery'),
	},
	{
		value: 'hidden',
		label: __('Hidden', 'modula-best-grid-gallery'),
	},
];

function motionSectionHeading(target) {
	if (target === 'card') {
		return __('Tile animation', 'modula-best-grid-gallery');
	}
	return __('Layer animation', 'modula-best-grid-gallery');
}

/**
 * @param {Object} props
 * @param {any} props.form
 * @param {'card'|'title'|'caption'|'social'} props.selectedTarget
 * @param {string} props.selectedTargetLabel
 * @param {string[]} props.linkedOverlaySlots
 */
export default function HoverBuilderMotionSection({
	form,
	selectedTarget,
	selectedTargetLabel,
	linkedOverlaySlots,
}) {
	return (
		<section className="modula-gallery-takeover__reorder-setup-block">
			<form.Field name="hover.builder">
				{(builderField) => {
					const builder =
						builderField.state.value &&
						typeof builderField.state.value === 'object'
							? builderField.state.value
							: {};
					const currentValue =
						selectedTarget === 'card'
							? builder.cardTreatment || 'zoom'
							: selectedTarget === 'title'
								? builder.titleEnter || 'fade'
								: selectedTarget === 'caption'
									? builder.captionEnter || 'fade'
									: builder.socialEnter || 'fade';
					const linkedSlots = Array.isArray(linkedOverlaySlots)
						? linkedOverlaySlots.filter((id) =>
								['title', 'caption', 'social'].includes(id)
							)
						: [];
					const applyMotionValue = (slug) => {
						if (selectedTarget === 'card') {
							builderField.handleChange({
								...builder,
								cardTreatment: slug,
							});
							return;
						}
						const canApplyGroup =
							linkedSlots.length > 1 &&
							linkedSlots.includes(selectedTarget);
						if (!canApplyGroup) {
							builderField.handleChange({
								...builder,
								[`${selectedTarget}Enter`]: slug,
							});
							return;
						}
						builderField.handleChange({
							...builder,
							titleEnter: linkedSlots.includes('title')
								? slug
								: builder.titleEnter,
							captionEnter: linkedSlots.includes('caption')
								? slug
								: builder.captionEnter,
							socialEnter: linkedSlots.includes('social')
								? slug
								: builder.socialEnter,
						});
					};
					const groupedMotionTarget =
						selectedTarget !== 'card' &&
						linkedSlots.length > 1 &&
						linkedSlots.includes(selectedTarget);
					const isCardTarget = selectedTarget === 'card';
					const timingSlots = groupedMotionTarget
						? linkedSlots
						: [selectedTarget];
					const timingKey = (slot, suffix) =>
						`${slot}Enter${suffix}Ms`;
					const cardTimingKey = (suffix) => `cardEnter${suffix}Ms`;
					const readTiming = (suffix, fallback, min, max) => {
						const sourceKey = isCardTarget
							? cardTimingKey(suffix)
							: timingKey(timingSlots[0] || 'title', suffix);
						const raw = Number(builder[sourceKey]);
						if (!Number.isFinite(raw)) {
							return fallback;
						}
						return Math.min(max, Math.max(min, Math.round(raw)));
					};
					const durationValue = readTiming(
						'Duration',
						280,
						120,
						1200
					);
					const delayValue = readTiming('Delay', 0, 0, 600);
					const staggerValue = readTiming('Stagger', 45, 0, 300);
					const applyTimingValue = (
						suffix,
						next,
						min,
						max,
						fallback
					) => {
						const raw = Number(next);
						const value = Number.isFinite(raw)
							? Math.min(max, Math.max(min, Math.round(raw)))
							: fallback;
						/** @type {Record<string, any>} */
						const nextBuilder = { ...builder };
						if (isCardTarget) {
							nextBuilder[cardTimingKey(suffix)] = value;
						} else {
							timingSlots.forEach((slotId) => {
								nextBuilder[timingKey(slotId, suffix)] = value;
							});
						}
						builderField.handleChange(nextBuilder);
					};
					const visibilityKey =
						selectedTarget === 'title'
							? 'titleVisibility'
							: selectedTarget === 'caption'
								? 'captionVisibility'
								: 'socialVisibility';
					const visibilityValue =
						selectedTarget === 'card'
							? 'on-hover'
							: typeof builder[visibilityKey] === 'string'
								? builder[visibilityKey]
								: 'on-hover';
					const motionOptions =
						selectedTarget === 'card'
							? CARD_OPTIONS
							: visibilityValue === 'hide-on-hover'
								? EXIT_OPTIONS
								: ENTER_OPTIONS;
					const applyVisibilityValue = (next) => {
						if (selectedTarget === 'card') {
							return;
						}
						const slug =
							next === 'always' ||
							next === 'hide-on-hover' ||
							next === 'on-hover'
								? next
								: 'on-hover';
						const canApplyGroup =
							linkedSlots.length > 1 &&
							linkedSlots.includes(selectedTarget);
						if (!canApplyGroup) {
							builderField.handleChange({
								...builder,
								[visibilityKey]: slug,
							});
							return;
						}
						builderField.handleChange({
							...builder,
							titleVisibility: linkedSlots.includes('title')
								? slug
								: builder.titleVisibility,
							captionVisibility: linkedSlots.includes('caption')
								? slug
								: builder.captionVisibility,
							socialVisibility: linkedSlots.includes('social')
								? slug
								: builder.socialVisibility,
						});
					};

					return (
						<>
							<div className="modula-gallery-takeover__hover-builder-motion-head">
								<h3 className="modula-gallery-takeover__reorder-setup-title">
									{motionSectionHeading(selectedTarget)}
								</h3>
							</div>
							<p className="modula-gallery-takeover__hover-builder-layer-help">
								{__(
									'When linked layers are selected, changing entrance animation updates the whole linked group.',
									'modula-best-grid-gallery'
								)}
							</p>
							<div className="modula-gallery-takeover__hover-builder-motion modula-settings-editor__inline-field-control">
								{groupedMotionTarget ? (
									<div className="modula-gallery-takeover__hover-builder-motion-badge-wrap">
										<span className="modula-gallery-takeover__hover-builder-inline-badge">
											{sprintf(
												/* translators: %d: number of linked layers */
												__(
													'Applies to %d linked layers',
													'modula-best-grid-gallery'
												),
												linkedSlots.length
											)}
										</span>
									</div>
								) : null}
								<SelectControl
									label={sprintf(
										/* translators: %s: selected layer name */
										__(
											'Preset for %s',
											'modula-best-grid-gallery'
										),
										selectedTargetLabel
									)}
									value={currentValue}
									options={motionOptions}
									onChange={(next) => applyMotionValue(next)}
								/>
								{selectedTarget === 'card' ? (
									<>
										<SelectControl
											label={__(
												'Graphic element',
												'modula-best-grid-gallery'
											)}
											value={
												builder.graphicElement || 'none'
											}
											options={GRAPHIC_OPTIONS}
											onChange={(next) =>
												builderField.handleChange({
													...builder,
													graphicElement:
														next || 'none',
												})
											}
										/>
										<SelectControl
											label={__(
												'Graphic visibility',
												'modula-best-grid-gallery'
											)}
											value={
												builder.graphicVisibility ||
												'on-hover'
											}
											options={GRAPHIC_VISIBILITY_OPTIONS}
											onChange={(next) =>
												builderField.handleChange({
													...builder,
													graphicVisibility:
														next === 'always'
															? 'always'
															: 'on-hover',
												})
											}
										/>
									</>
								) : (
									<SelectControl
										label={__(
											'Layer visibility',
											'modula-best-grid-gallery'
										)}
										value={visibilityValue}
										options={VISIBILITY_OPTIONS}
										onChange={(next) =>
											applyVisibilityValue(next)
										}
									/>
								)}
								<RangeControl
									__next40pxDefaultSize
									label={__(
										'Duration (ms)',
										'modula-best-grid-gallery'
									)}
									value={durationValue}
									onChange={(next) =>
										applyTimingValue(
											'Duration',
											next,
											120,
											1200,
											280
										)
									}
									min={120}
									max={1200}
									step={10}
								/>
								<RangeControl
									__next40pxDefaultSize
									label={__(
										'Base delay (ms)',
										'modula-best-grid-gallery'
									)}
									value={delayValue}
									onChange={(next) =>
										applyTimingValue(
											'Delay',
											next,
											0,
											600,
											0
										)
									}
									min={0}
									max={600}
									step={10}
								/>
								{isCardTarget ? null : (
									<RangeControl
										__next40pxDefaultSize
										label={__(
											'Layer stagger (ms)',
											'modula-best-grid-gallery'
										)}
										value={staggerValue}
										onChange={(next) =>
											applyTimingValue(
												'Stagger',
												next,
												0,
												300,
												45
											)
										}
										min={0}
										max={300}
										step={5}
									/>
								)}
								<FieldValidationError fieldApi={builderField} />
							</div>
						</>
					);
				}}
			</form.Field>
		</section>
	);
}
