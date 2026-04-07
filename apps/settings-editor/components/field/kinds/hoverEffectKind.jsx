import { __ } from '@wordpress/i18n';
import { SelectControl, TextControl } from '@wordpress/components';
import { buildHoverEffectOptions } from '../../../utils/buildHoverEffectOptions';

/**
 * @param {Object}           ctx
 * @param {*}                ctx.value
 * @param {Function}         ctx.onChange
 * @param {boolean}          ctx.disabled
 * @param {string|undefined} ctx.help
 */
export function renderHoverEffectKind({ value, onChange, disabled, help }) {
	const {
		options: opts,
		catalog,
		normalizedValue: v,
	} = buildHoverEffectOptions(value);
	if (opts.length === 0) {
		return (
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				value={v}
				onChange={onChange}
				disabled={disabled}
				help={
					help ||
					__(
						'Hover catalog not loaded; enter effect slug manually.',
						'modula-best-grid-gallery'
					)
				}
			/>
		);
	}
	let sel = null;
	if (v && catalog && typeof catalog === 'object') {
		const entry = catalog[v];
		sel = typeof entry === 'object' ? entry : null;
	}
	return (
		<div className="modula-settings-editor__hover-effect-control">
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label=""
				hideLabelFromVision
				value={v}
				options={opts}
				onChange={onChange}
				disabled={disabled}
				help={undefined}
			/>
			<div className="modula-settings-editor__hover-effect-extra">
				<p className="modula-settings-editor__hover-effect-hint">
					{__(
						'Hover over an image in the gallery to preview this effect.',
						'modula-best-grid-gallery'
					)}
				</p>
				{sel && (
					<ul
						className="modula-settings-editor__hover-effect-badges"
						aria-label={__(
							'Effect supports',
							'modula-best-grid-gallery'
						)}
					>
						{sel.supportsTitle ? (
							<li>{__('Title', 'modula-best-grid-gallery')}</li>
						) : null}
						{sel.supportsCaption ? (
							<li>{__('Caption', 'modula-best-grid-gallery')}</li>
						) : null}
						{sel.supportsSocial ? (
							<li>
								{__('Social icons', 'modula-best-grid-gallery')}
							</li>
						) : null}
						{sel.extraScript ? (
							<li>
								{__(
									'Loads extra script',
									'modula-best-grid-gallery'
								)}
							</li>
						) : null}
					</ul>
				)}
			</div>
		</div>
	);
}
