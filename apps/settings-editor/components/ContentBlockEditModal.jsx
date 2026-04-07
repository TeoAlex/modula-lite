/**
 * Modal: edit v2 content block (headline, optional subtitle & WYSIWYG, colors).
 */
import { useCallback, useEffect, useMemo, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { DEFAULT_CONTENT_BLOCK_BACKGROUND } from 'gallery-shared/utils/contentBlockContrast';
import {
	BLOCK_FONT_FAMILY_CSS,
	DEFAULT_BLOCK_FONT_PRESET,
	DEFAULT_BLOCK_PADDING_PRESET,
	formatGoogleFontPresetDisplayName,
	getContentBlockGoogleFontPresetKeys,
} from 'gallery-shared/utils/contentBlockLayout';
import {
	Button,
	Modal,
	SelectControl,
	TextControl,
	TextareaControl,
} from '@wordpress/components';
import CompactColorControl from './field/CompactColorControl';

/**
 * @param {string} editorId Textarea id passed to wp.editor.initialize.
 * @return {string} Saved HTML from TinyMCE or textarea value.
 */
export function readWpEditorHtml(editorId) {
	if (typeof document === 'undefined') {
		return '';
	}
	const ed = window.tinymce?.get(editorId);
	if (ed && typeof ed.save === 'function') {
		ed.save();
	}
	const ta = document.getElementById(editorId);
	if (ta && 'value' in ta) {
		return String(/** @type {HTMLTextAreaElement} */ (ta).value);
	}
	return '';
}

/**
 * @param {Object} row Bootstrap / Redux content_block row.
 */
function createContentBlockEditInitialState(row) {
	const padRaw = String(row.blockPaddingPreset || '')
		.trim()
		.toLowerCase();
	const fontRaw = String(row.blockFontPreset || '')
		.trim()
		.toLowerCase();
	return {
		title: String(row.title || '').trim(),
		description: String(row.description || '').trim(),
		blockBodyHtml: String(row.blockBodyHtml || '<p></p>'),
		bg:
			typeof row.blockBackgroundColor === 'string' &&
			row.blockBackgroundColor
				? row.blockBackgroundColor
				: DEFAULT_CONTENT_BLOCK_BACKGROUND,
		fgHex:
			typeof row.blockTextColor === 'string'
				? row.blockTextColor.trim()
				: '',
		blockPaddingPreset: ['tight', 'default', 'medium', 'generous'].includes(
			padRaw
		)
			? padRaw
			: DEFAULT_BLOCK_PADDING_PRESET,
		blockFontPreset: Object.prototype.hasOwnProperty.call(
			BLOCK_FONT_FAMILY_CSS,
			fontRaw
		)
			? fontRaw
			: DEFAULT_BLOCK_FONT_PRESET,
	};
}

/**
 * @param {Object|null} row
 */
function contentBlockRowStableKey(row) {
	if (!row) {
		return 'none';
	}
	return String(row.embeddedId || row.id || 'new').replace(
		/[^a-zA-Z0-9_-]/g,
		'-'
	);
}

/**
 * @param {Object}                            props
 * @param {Object}                            props.initialRow
 * @param {Function}                          props.onClose
 * @param {(fields: Object) => Promise<void>} props.onSave
 */
function ContentBlockEditModalBody({ initialRow, onClose, onSave }) {
	const editorId = useMemo(() => {
		const raw = contentBlockRowStableKey(initialRow);
		return `modula-cb-wysiwyg-${raw}`;
	}, [initialRow]);

	const [title, setTitle] = useState(
		() => createContentBlockEditInitialState(initialRow).title
	);
	const [description, setDescription] = useState(
		() => createContentBlockEditInitialState(initialRow).description
	);
	const [blockBodyHtml, setBlockBodyHtml] = useState(
		() => createContentBlockEditInitialState(initialRow).blockBodyHtml
	);
	const [bg, setBg] = useState(
		() => createContentBlockEditInitialState(initialRow).bg
	);
	const [fgHex, setFgHex] = useState(
		() => createContentBlockEditInitialState(initialRow).fgHex
	);
	const [blockPaddingPreset, setBlockPaddingPreset] = useState(
		() => createContentBlockEditInitialState(initialRow).blockPaddingPreset
	);
	const [blockFontPreset, setBlockFontPreset] = useState(
		() => createContentBlockEditInitialState(initialRow).blockFontPreset
	);
	const [saving, setSaving] = useState(false);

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
			label: sprintf(
				/* translators: %s: Google Font family name (e.g. "Inter"). */
				__('Google Fonts: %s', 'modula-best-grid-gallery'),
				formatGoogleFontPresetDisplayName(value)
			),
		}));
		return [...system, ...google];
	}, []);

	useEffect(() => {
		const wp = window.wp;
		if (!wp?.editor?.initialize) {
			return undefined;
		}
		let cancelled = false;
		const t = window.setTimeout(() => {
			if (cancelled) {
				return;
			}
			const ta = document.getElementById(editorId);
			if (!ta) {
				return;
			}
			try {
				wp.editor.initialize(editorId, {
					tinymce: {
						wpautop: true,
						toolbar1:
							'formatselect,bold,italic,link,bullist,numlist,blockquote,alignleft,aligncenter,alignright',
						setup(editor) {
							editor.on('change keyup input', () => {
								setBlockBodyHtml(editor.getContent());
							});
						},
					},
					quicktags: true,
					mediaButtons: false,
				});
			} catch {
				/* use HTML fallback */
			}
		}, 100);
		return () => {
			cancelled = true;
			window.clearTimeout(t);
			try {
				wp?.editor?.remove?.(editorId);
			} catch {
				/* ignore */
			}
		};
	}, [editorId]);

	const applyFgHex = useCallback((raw) => {
		const t = String(raw).trim();
		if (!t) {
			setFgHex('');
			return;
		}
		if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(t)) {
			setFgHex(t);
		}
	}, []);

	const handleSave = useCallback(async () => {
		const hasTiny =
			typeof window !== 'undefined' &&
			Boolean(window.wp?.editor?.initialize);
		const body = hasTiny ? readWpEditorHtml(editorId) : blockBodyHtml;
		const fgOut =
			fgHex && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(fgHex)
				? fgHex
				: '';
		setSaving(true);
		try {
			await onSave({
				title: title.trim(),
				description: description.trim(),
				blockBodyHtml: body,
				blockBackgroundColor: bg,
				blockTextColor: fgOut,
				blockPaddingPreset,
				blockFontPreset,
			});
			onClose();
		} finally {
			setSaving(false);
		}
	}, [
		editorId,
		blockBodyHtml,
		title,
		description,
		bg,
		fgHex,
		blockPaddingPreset,
		blockFontPreset,
		onSave,
		onClose,
	]);

	const hasWpEditor = Boolean(window.wp?.editor?.initialize);

	return (
		<Modal
			className="modula-content-block-edit-modal"
			title={__('Edit content block', 'modula-best-grid-gallery')}
			onRequestClose={onClose}
			isDismissible={!saving}
			shouldCloseOnClickOutside={!saving}
			shouldCloseOnEsc={!saving}
		>
			<div className="modula-content-block-edit">
				<p className="modula-content-block-edit__intro">
					{__(
						'Start with a short headline — it is shown large on the tile. Add a subtitle or formatted text only when you need extra detail (links, lists).',
						'modula-best-grid-gallery'
					)}
				</p>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={__('Headline', 'modula-best-grid-gallery')}
					placeholder={__(
						'e.g. Summer drop is live',
						'modula-best-grid-gallery'
					)}
					value={title}
					onChange={setTitle}
					disabled={saving}
				/>
				<TextareaControl
					__next40pxDefaultSize
					label={__(
						'Subtitle (plain text)',
						'modula-best-grid-gallery'
					)}
					help={__(
						'Optional. A smaller line under the headline. Leave empty for a single bold message.',
						'modula-best-grid-gallery'
					)}
					value={description}
					onChange={setDescription}
					disabled={saving}
					rows={2}
				/>
				<div className="modula-content-block-edit__body">
					<span className="components-base-control__label">
						{__(
							'Formatted text (optional)',
							'modula-best-grid-gallery'
						)}
					</span>
					<p className="modula-content-block-edit__hint modula-content-block-edit__hint--tight">
						{__(
							'Use for links, lists, or longer copy. Simple “poster” tiles can leave this empty.',
							'modula-best-grid-gallery'
						)}
					</p>
					{hasWpEditor ? (
						<textarea
							id={editorId}
							key={editorId}
							className="modula-content-block-edit__textarea wp-editor-area"
							defaultValue={blockBodyHtml}
							rows={10}
						/>
					) : (
						<TextareaControl
							__next40pxDefaultSize
							label={__(
								'Formatted text (HTML)',
								'modula-best-grid-gallery'
							)}
							hideLabelFromVision
							value={blockBodyHtml}
							onChange={setBlockBodyHtml}
							disabled={saving}
							rows={14}
						/>
					)}
					{!hasWpEditor ? (
						<p className="modula-content-block-edit__hint">
							{__(
								'Visual editor unavailable; editing raw HTML.',
								'modula-best-grid-gallery'
							)}
						</p>
					) : null}
				</div>
				<div className="modula-content-block-edit__layout">
					<span className="components-base-control__label">
						{__('Spacing & font', 'modula-best-grid-gallery')}
					</span>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={__(
							'Padding inside the tile',
							'modula-best-grid-gallery'
						)}
						value={blockPaddingPreset}
						options={paddingOptions}
						onChange={setBlockPaddingPreset}
						disabled={saving}
						help={__(
							'Increases space between the tile edge and your text.',
							'modula-best-grid-gallery'
						)}
					/>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={__('Typeface', 'modula-best-grid-gallery')}
						value={blockFontPreset}
						options={fontOptions}
						onChange={setBlockFontPreset}
						disabled={saving}
						help={__(
							'System stacks need no extra assets. Google Fonts choices load one stylesheet on the front (and in this preview).',
							'modula-best-grid-gallery'
						)}
					/>
				</div>
				<div className="modula-content-block-edit__colors">
					<span className="components-base-control__label">
						{__('Tile background', 'modula-best-grid-gallery')}
					</span>
					<CompactColorControl
						value={bg}
						onChange={setBg}
						disabled={saving}
					/>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={__(
							'Text color (hex, optional)',
							'modula-best-grid-gallery'
						)}
						value={fgHex}
						onChange={applyFgHex}
						onBlur={() => {
							if (
								fgHex &&
								!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(
									fgHex
								)
							) {
								setFgHex('');
							}
						}}
						disabled={saving}
						placeholder="#ffffff"
						help={__(
							'Leave empty for automatic contrast on the chosen tile color.',
							'modula-best-grid-gallery'
						)}
					/>
				</div>
				<div className="modula-content-block-edit__footer">
					<Button
						variant="tertiary"
						onClick={onClose}
						disabled={saving}
					>
						{__('Cancel', 'modula-best-grid-gallery')}
					</Button>
					<Button
						variant="primary"
						onClick={() => void handleSave()}
						isBusy={saving}
						disabled={saving}
					>
						{__('Save block', 'modula-best-grid-gallery')}
					</Button>
				</div>
			</div>
		</Modal>
	);
}

/**
 * @param {Object}                            props
 * @param {boolean}                           props.isOpen
 * @param {Function}                          props.onClose
 * @param {Object|null}                       props.initialRow Bootstrap / Redux content_block row.
 * @param {(fields: Object) => Promise<void>} props.onSave
 */
export default function ContentBlockEditModal({
	isOpen,
	onClose,
	initialRow,
	onSave,
}) {
	if (!isOpen || !initialRow) {
		return null;
	}

	const rowKey = contentBlockRowStableKey(initialRow);

	return (
		<ContentBlockEditModalBody
			key={rowKey}
			initialRow={initialRow}
			onClose={onClose}
			onSave={onSave}
		/>
	);
}
