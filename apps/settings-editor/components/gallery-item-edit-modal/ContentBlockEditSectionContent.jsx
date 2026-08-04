/**
 * Active section fields for content block editing in the unified modal.
 */
import { useMemo } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	BaseControl,
	Button,
	SelectControl,
	TextControl,
	TextareaControl,
} from '@wordpress/components';
import { contentBlockTextColorPaletteForBackground } from 'gallery-shared/utils/contentBlockContrast';
import {
	formatGoogleFontPresetDisplayName,
	getContentBlockGoogleFontPresetKeys,
} from 'gallery-shared/utils/contentBlockLayout';
import { CONTENT_BLOCK_MODAL_SECTIONS } from '../../constants/contentBlockModalSections';
import CompactColorControl from '../field/CompactColorControl';
import WpClassicCaptionEditor from '../field/WpClassicCaptionEditor';
import ContentBlockBackgroundFields from './ContentBlockBackgroundFields';
import {
	CONTENT_BLOCK_BODY_TINYMCE_OPTIONS,
	resolveContentBlockTextColor,
} from '../../utils/contentBlockEditState';

/**
 * @param {Object}   props
 * @param {string}   props.sectionName
 * @param {Object}   props.state
 * @param {Function} props.setState
 * @param {string}   props.editorInstanceKey Stable key for WpClassicCaptionEditor.
 * @param {boolean}  props.disabled
 * @param {boolean}  props.hasWpEditor
 */
export default function ContentBlockEditSectionContent({
	sectionName,
	state,
	setState,
	editorInstanceKey,
	disabled,
	hasWpEditor,
}) {
	const fieldIdPrefix = `modula-cb-${editorInstanceKey}`;
	const sectionMeta = CONTENT_BLOCK_MODAL_SECTIONS.find(
		(s) => s.name === sectionName
	);

	const textColorPalette = useMemo(() => {
		const hasImage =
			Number(state.blockBackgroundImageId) > 0 ||
			(typeof state.blockBackgroundImageUrl === 'string' &&
				state.blockBackgroundImageUrl.trim() !== '');
		if (hasImage) {
			const solid = resolveContentBlockTextColor({
				...state,
				fgHex: '',
			});
			return solid === '#ffffff'
				? ['#ffffff', '#111111']
				: ['#111111', '#ffffff'];
		}
		return contentBlockTextColorPaletteForBackground(state.bg);
	}, [state]);
	const effectiveTextColor = resolveContentBlockTextColor(state);
	const useCustomTextColor = Boolean(state.fgHex);

	const paddingOptions = useMemo(
		() => [
			{
				label: __('Tight', 'modula-best-grid-gallery'),
				value: 'tight',
			},
			{
				label: __('Default', 'modula-best-grid-gallery'),
				value: 'default',
			},
			{
				label: __('Comfortable', 'modula-best-grid-gallery'),
				value: 'medium',
			},
			{
				label: __('Roomy', 'modula-best-grid-gallery'),
				value: 'generous',
			},
		],
		[]
	);

	const fontOptions = useMemo(() => {
		const system = [
			{
				label: __('System / UI', 'modula-best-grid-gallery'),
				value: 'default',
			},
			{
				label: __('Serif', 'modula-best-grid-gallery'),
				value: 'serif',
			},
			{
				label: __('Monospace', 'modula-best-grid-gallery'),
				value: 'mono',
			},
			{
				label: __(
					'Bold poster (Arial Black)',
					'modula-best-grid-gallery'
				),
				value: 'display',
			},
		];
		const google = getContentBlockGoogleFontPresetKeys().map((value) => ({
			value,
			label: formatGoogleFontPresetDisplayName(value),
		}));
		return [...system, ...google];
	}, []);

	let sectionBody = null;

	if (sectionName === 'content') {
		sectionBody = (
			<div className="modula-image-metadata-modal__section-fields">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={__('Headline', 'modula-best-grid-gallery')}
					placeholder={__(
						'e.g. Summer drop is live',
						'modula-best-grid-gallery'
					)}
					value={state.title}
					onChange={(title) =>
						setState((prev) => ({ ...prev, title }))
					}
					disabled={disabled}
					help={__(
						'Shown large on the tile. Keep it short for poster-style blocks.',
						'modula-best-grid-gallery'
					)}
				/>
				<TextareaControl
					__next40pxDefaultSize
					label={__(
						'Subtitle (plain text)',
						'modula-best-grid-gallery'
					)}
					value={state.description}
					onChange={(description) =>
						setState((prev) => ({ ...prev, description }))
					}
					disabled={disabled}
					rows={2}
					help={__(
						'Optional. A smaller line under the headline.',
						'modula-best-grid-gallery'
					)}
				/>
				<div className="modula-content-block-edit__body">
					<BaseControl
						id={`${fieldIdPrefix}-body`}
						label={__(
							'Formatted text (optional)',
							'modula-best-grid-gallery'
						)}
						help={__(
							'Use for links, lists, or longer copy. Simple poster tiles can leave this empty.',
							'modula-best-grid-gallery'
						)}
						className="modula-content-block-edit__body-control"
					>
						{hasWpEditor ? (
							<WpClassicCaptionEditor
								editorInstanceKey={editorInstanceKey}
								value={state.blockBodyHtml}
								onChange={(blockBodyHtml) =>
									setState((prev) => ({
										...prev,
										blockBodyHtml,
									}))
								}
								disabled={disabled}
								accessibleLabel={__(
									'Formatted text (optional)',
									'modula-best-grid-gallery'
								)}
								className="modula-content-block-edit__textarea wp-editor-area"
								rows={10}
								tinymceOptions={
									CONTENT_BLOCK_BODY_TINYMCE_OPTIONS
								}
								preventInitFocus
							/>
						) : (
							<TextareaControl
								__next40pxDefaultSize
								label={__(
									'Formatted text (HTML)',
									'modula-best-grid-gallery'
								)}
								hideLabelFromVision
								value={state.blockBodyHtml}
								onChange={(blockBodyHtml) =>
									setState((prev) => ({
										...prev,
										blockBodyHtml,
									}))
								}
								disabled={disabled}
								rows={14}
							/>
						)}
					</BaseControl>
				</div>
			</div>
		);
	} else if (sectionName === 'spacing-font') {
		sectionBody = (
			<div className="modula-image-metadata-modal__section-fields modula-content-block-edit__layout-grid">
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={__(
						'Padding inside the tile',
						'modula-best-grid-gallery'
					)}
					value={state.blockPaddingPreset}
					options={paddingOptions}
					onChange={(blockPaddingPreset) =>
						setState((prev) => ({ ...prev, blockPaddingPreset }))
					}
					disabled={disabled}
					help={__(
						'Increases space between the tile edge and your text.',
						'modula-best-grid-gallery'
					)}
				/>
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={__('Typeface', 'modula-best-grid-gallery')}
					value={state.blockFontPreset}
					options={fontOptions}
					onChange={(blockFontPreset) =>
						setState((prev) => ({ ...prev, blockFontPreset }))
					}
					disabled={disabled}
					help={__(
						'System stacks need no extra assets. Other typefaces use font files bundled with Modula on your site.',
						'modula-best-grid-gallery'
					)}
				/>
			</div>
		);
	} else if (sectionName === 'colors') {
		sectionBody = (
			<div className="modula-image-metadata-modal__section-fields modula-content-block-edit__colors">
				<div className="modula-content-block-edit__color-field">
					<label
						className="modula-content-block-edit__color-label"
						htmlFor={`${fieldIdPrefix}-bg`}
					>
						{__('Tile background', 'modula-best-grid-gallery')}
					</label>
					<div
						className={`modula-settings-editor__color-picker modula-settings-editor__color-picker--swatch${
							disabled ? ' is-disabled' : ''
						}`}
					>
						<CompactColorControl
							variant="swatch"
							value={state.bg}
							onChange={(bg) =>
								setState((prev) => ({ ...prev, bg }))
							}
							disabled={disabled}
						/>
					</div>
				</div>
				<ContentBlockBackgroundFields
					state={state}
					setState={setState}
					disabled={disabled}
					editorId={fieldIdPrefix}
				/>
				<div className="modula-content-block-edit__color-field modula-content-block-edit__color-field--text">
					<div className="modula-content-block-edit__color-field-header">
						<label
							className="modula-content-block-edit__color-label"
							htmlFor={`${fieldIdPrefix}-fg`}
						>
							{__('Text color', 'modula-best-grid-gallery')}
						</label>
					</div>
					<div className="modula-content-block-edit__text-color-control">
						<div className="modula-content-block-edit__text-color-mode-row">
							<Button
								size="small"
								variant={
									useCustomTextColor ? 'secondary' : 'primary'
								}
								onClick={() =>
									setState((prev) => ({ ...prev, fgHex: '' }))
								}
								disabled={disabled}
							>
								{__('Auto', 'modula-best-grid-gallery')}
							</Button>
							<Button
								size="small"
								variant={
									useCustomTextColor ? 'primary' : 'secondary'
								}
								onClick={() =>
									setState((prev) => ({
										...prev,
										fgHex: useCustomTextColor
											? prev.fgHex
											: effectiveTextColor,
									}))
								}
								disabled={disabled}
							>
								{__('Custom', 'modula-best-grid-gallery')}
							</Button>
						</div>
						{!useCustomTextColor ? (
							<div className="modula-content-block-edit__auto-scheme">
								<p className="modula-content-block-edit__hint modula-content-block-edit__hint--auto">
									{sprintf(
										/* translators: %s: computed text color hex value. */
										__(
											'Auto scheme active: %s',
											'modula-best-grid-gallery'
										),
										effectiveTextColor
									)}
								</p>
								<div className="modula-content-block-edit__auto-scheme-swatches">
									{textColorPalette.map((hex) => (
										<button
											key={hex}
											type="button"
											className="modula-content-block-edit__auto-swatch"
											style={{
												backgroundColor: hex,
												borderColor:
													hex === effectiveTextColor
														? '#1d4ed8'
														: '#d0d5dd',
											}}
											onClick={() =>
												setState((prev) => ({
													...prev,
													fgHex: hex,
												}))
											}
											disabled={disabled}
											aria-label={sprintf(
												/* translators: %s: color hex value. */
												__(
													'Use suggested text color %s',
													'modula-best-grid-gallery'
												),
												hex
											)}
											title={hex}
										/>
									))}
								</div>
							</div>
						) : (
							<div
								className={`modula-settings-editor__color-picker modula-settings-editor__color-picker--swatch${
									disabled ? ' is-disabled' : ''
								}`}
							>
								<CompactColorControl
									variant="swatch"
									value={effectiveTextColor}
									onChange={(fgHex) =>
										setState((prev) => ({ ...prev, fgHex }))
									}
									disabled={disabled}
								/>
							</div>
						)}
						<p className="modula-content-block-edit__hint modula-content-block-edit__hint--text-color">
							{__(
								'Auto keeps text readable based on the selected tile background.',
								'modula-best-grid-gallery'
							)}
						</p>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="modula-image-metadata-modal__section">
			{sectionMeta ? (
				<header className="modula-image-metadata-modal__section-header">
					<h3 className="modula-image-metadata-modal__section-title">
						{sectionMeta.title}
					</h3>
					{sectionMeta.description ? (
						<p className="modula-image-metadata-modal__section-description">
							{sectionMeta.description}
						</p>
					) : null}
				</header>
			) : null}
			{sectionBody}
		</div>
	);
}
