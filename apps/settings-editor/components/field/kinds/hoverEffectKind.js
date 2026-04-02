import { __ } from '@wordpress/i18n';
import { SelectControl, TextControl } from '@wordpress/components';
import { getModulaSettingsEditorConfig } from '../../../config/modulaSettingsEditorConfig';
import { isNil } from '../../../logic/isNil';

/**
 * @param {Object}           ctx
 * @param {*}                ctx.value
 * @param {Function}         ctx.onChange
 * @param {boolean}          ctx.disabled
 * @param {string|undefined} ctx.help
 */
export function renderHoverEffectKind({ value, onChange, disabled, help }) {
	const catalog = getModulaSettingsEditorConfig().hoverEffects ?? null;
	/** @type {{ value: string, label: string }[]} */
	const opts = [];
	if (catalog && typeof catalog === 'object') {
		for (const [slug, meta] of Object.entries(catalog)) {
			let label = slug;
			if (
				meta &&
				typeof meta === 'object' &&
				typeof meta.label === 'string'
			) {
				label = meta.label;
			}
			opts.push({ value: slug, label });
		}
	}
	const v = isNil(value) || value === '' ? '' : String(value);
	if (v && !opts.some((o) => o.value === v)) {
		opts.unshift({ value: v, label: v });
	}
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
	if (v && catalog && typeof catalog[v] === 'object') {
		sel = catalog[v];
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
