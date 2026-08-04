import { useMemo, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, Modal, Notice, TextareaControl } from '@wordpress/components';

const IMPORTABLE_BUILDER_KEYS = new Set([
	'slotPositions',
	'cardTreatment',
	'graphicElement',
	'graphicVisibility',
	'dimOverlay',
	'titleEnter',
	'captionEnter',
	'socialEnter',
	'titleVisibility',
	'captionVisibility',
	'socialVisibility',
	'cardEnterDurationMs',
	'cardEnterDelayMs',
	'titleEnterDurationMs',
	'captionEnterDurationMs',
	'socialEnterDurationMs',
	'titleEnterDelayMs',
	'captionEnterDelayMs',
	'socialEnterDelayMs',
	'titleEnterStaggerMs',
	'captionEnterStaggerMs',
	'socialEnterStaggerMs',
]);

/**
 * @param {unknown} value
 * @returns {Record<string, any>|null}
 */
function asObject(value) {
	if (!value || typeof value !== 'object' || Array.isArray(value)) {
		return null;
	}
	return /** @type {Record<string, any>} */ (value);
}

/**
 * @param {Record<string, any>} raw
 * @returns {{ builderPatch: Record<string, any>, hoverPatch: Record<string, any> }}
 */
function normalizeImportPayload(raw) {
	const root = asObject(raw) || {};
	const explicitBuilder =
		asObject(root.builder) || asObject(root.hoverBuilder) || null;
	const sourceBuilder = explicitBuilder || root;
	const builderPatch = {};
	Object.keys(sourceBuilder).forEach((key) => {
		if (IMPORTABLE_BUILDER_KEYS.has(key)) {
			builderPatch[key] = sourceBuilder[key];
		}
	});

	const hoverPatch = {};
	const hover = asObject(root.hover);
	if (hover) {
		if (typeof hover.hoverColor === 'string') {
			hoverPatch.hoverColor = hover.hoverColor;
		}
		if (Number.isFinite(Number(hover.hoverOpacity))) {
			hoverPatch.hoverOpacity = Number(hover.hoverOpacity);
		}
	}

	return { builderPatch, hoverPatch };
}

/**
 * @param {Record<string, any>} currentBuilder
 * @param {Record<string, any>} builderPatch
 * @returns {Record<string, any>}
 */
function mergeBuilderPatch(currentBuilder, builderPatch) {
	const next = { ...currentBuilder, ...builderPatch };
	const currentPos = asObject(currentBuilder.slotPositions) || {};
	const patchPos = asObject(builderPatch.slotPositions);
	if (patchPos) {
		next.slotPositions = {
			...currentPos,
			...patchPos,
			title: {
				...(asObject(currentPos.title) || {}),
				...(asObject(patchPos.title) || {}),
			},
			caption: {
				...(asObject(currentPos.caption) || {}),
				...(asObject(patchPos.caption) || {}),
			},
			social: {
				...(asObject(currentPos.social) || {}),
				...(asObject(patchPos.social) || {}),
			},
		};
	}
	return next;
}

/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {() => void} props.onClose
 * @param {Record<string, any>} props.currentBuilder
 * @param {string} props.currentHoverColor
 * @param {number} props.currentHoverOpacity
 * @param {(nextBuilder: Record<string, any>, hoverPatch: Record<string, any>) => void} props.onApply
 */
export default function HoverBuilderPresetJsonModal({
	isOpen,
	onClose,
	currentBuilder,
	currentHoverColor,
	currentHoverOpacity,
	onApply,
}) {
	const exportPayload = useMemo(
		() => ({
			builder: currentBuilder || {},
			hover: {
				hoverColor: currentHoverColor || '#000000',
				hoverOpacity: Number.isFinite(Number(currentHoverOpacity))
					? Number(currentHoverOpacity)
					: 55,
			},
		}),
		[currentBuilder, currentHoverColor, currentHoverOpacity]
	);
	const [rawJson, setRawJson] = useState('');
	const [error, setError] = useState('');
	const [copyLabel, setCopyLabel] = useState('');

	if (!isOpen) {
		return null;
	}

	const handleLoadCurrent = () => {
		setRawJson(JSON.stringify(exportPayload, null, 2));
		setError('');
	};

	const handleCopyCurrent = async () => {
		const text = JSON.stringify(exportPayload, null, 2);
		try {
			await navigator.clipboard?.writeText(text);
			setCopyLabel(__('Copied', 'modula-best-grid-gallery'));
		} catch (_err) {
			setCopyLabel(__('Copy failed', 'modula-best-grid-gallery'));
		}
	};

	const handleApply = () => {
		let parsed;
		try {
			parsed = JSON.parse(rawJson || '{}');
		} catch (_err) {
			setError(__('Invalid JSON format.', 'modula-best-grid-gallery'));
			return;
		}
		const { builderPatch, hoverPatch } = normalizeImportPayload(parsed);
		if (
			Object.keys(builderPatch).length === 0 &&
			Object.keys(hoverPatch).length === 0
		) {
			setError(
				__(
					'No preset keys found. Use "builder" and/or "hover" fields.',
					'modula-best-grid-gallery'
				)
			);
			return;
		}
		const nextBuilder = mergeBuilderPatch(currentBuilder || {}, builderPatch);
		onApply(nextBuilder, hoverPatch);
		setError('');
		onClose();
	};

	return (
		<Modal
			title={__('Import / export preset JSON', 'modula-best-grid-gallery')}
			onRequestClose={onClose}
			shouldCloseOnClickOutside={false}
			size="large"
		>
			<p>
				{__(
					'Paste JSON to import only the preset fields you want to update. Export includes current builder + hover overlay values.',
					'modula-best-grid-gallery'
				)}
			</p>
			<div className="modula-gallery-takeover__hover-builder-link-overlay-actions">
				<Button type="button" variant="secondary" onClick={handleLoadCurrent}>
					{__('Load current JSON', 'modula-best-grid-gallery')}
				</Button>
				<Button type="button" variant="tertiary" onClick={handleCopyCurrent}>
					{copyLabel || __('Copy current JSON', 'modula-best-grid-gallery')}
				</Button>
			</div>
			<TextareaControl
				label={__('Preset JSON', 'modula-best-grid-gallery')}
				value={rawJson}
				onChange={(next) => {
					setRawJson(next);
					setError('');
				}}
				rows={16}
				help={__(
					'Accepted shape: { "builder": { ... }, "hover": { "hoverColor": "#000000", "hoverOpacity": 55 } }',
					'modula-best-grid-gallery'
				)}
			/>
			{error ? (
				<Notice status="error" isDismissible={false}>
					{error}
				</Notice>
			) : null}
			<div className="modula-gallery-takeover__hover-builder-link-overlay-actions">
				<Button type="button" variant="tertiary" onClick={onClose}>
					{__('Cancel', 'modula-best-grid-gallery')}
				</Button>
				<Button type="button" variant="primary" onClick={handleApply}>
					{__('Apply JSON', 'modula-best-grid-gallery')}
				</Button>
			</div>
		</Modal>
	);
}
