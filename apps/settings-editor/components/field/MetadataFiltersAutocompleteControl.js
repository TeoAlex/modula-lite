/**
 * Comma-separated image filters with suggestions from gallery settings (Pro).
 */

import { __, sprintf } from '@wordpress/i18n';
import { useMemo } from '@wordpress/element';
import { useSelector } from 'react-redux';
import { TextControl } from '@wordpress/components';

/**
 * @param {Object}   props
 * @param {string}   props.value
 * @param {Function} props.onChange
 * @param {boolean}  props.disabled
 * @param {string}   [props.help]
 */
export default function MetadataFiltersAutocompleteControl({
	value,
	onChange,
	disabled,
	help,
}) {
	const filterNames = useSelector((s) => {
		const raw = s.gallery?.settings?.filters?.filters;
		if (!Array.isArray(raw)) {
			return [];
		}
		const seen = new Set();
		const out = [];
		for (const x of raw) {
			const t = String(x).trim();
			if (t && !seen.has(t.toLowerCase())) {
				seen.add(t.toLowerCase());
				out.push(t);
			}
		}
		return out.sort((a, b) => a.localeCompare(b));
	});

	const full = String(value || '');
	const lastComma = full.lastIndexOf(',');
	const needle =
		lastComma >= 0 ? full.slice(lastComma + 1).trim() : full.trim();

	const suggestions = useMemo(() => {
		if (needle.length < 1) {
			return [];
		}
		const n = needle.toLowerCase();
		return filterNames
			.filter((name) => name.toLowerCase().includes(n))
			.slice(0, 12);
	}, [filterNames, needle]);

	const exactGalleryMatch = filterNames.some(
		(name) => name.toLowerCase() === needle.toLowerCase()
	);
	const showAddNew =
		needle.length > 0 && !exactGalleryMatch && suggestions.length === 0;

	function commitLastSegment(cleanRaw) {
		const clean = String(cleanRaw).trim();
		if (!clean) {
			return;
		}
		const rawParts = full.split(',');
		if (rawParts.length <= 1) {
			onChange(clean);
			return;
		}
		const head = rawParts.slice(0, -1).map((s) => s.trim());
		onChange([...head, clean].filter(Boolean).join(', '));
	}

	return (
		<div className="modula-image-metadata-modal__filters-ac">
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				value={full}
				onChange={onChange}
				disabled={disabled}
				help={help}
				placeholder={__(
					'Filter names, comma-separated',
					'modula-best-grid-gallery'
				)}
			/>
			{suggestions.length > 0 ? (
				<div className="modula-image-metadata-modal__filters-suggest">
					<ul className="modula-image-metadata-modal__filters-suggest-list">
						{suggestions.map((name) => (
							<li key={name}>
								<button
									type="button"
									className="modula-image-metadata-modal__filters-suggest-item"
									onClick={() => commitLastSegment(name)}
								>
									{name}
								</button>
							</li>
						))}
					</ul>
				</div>
			) : null}
			{showAddNew ? (
				<div className="modula-image-metadata-modal__filters-suggest">
					<button
						type="button"
						className="modula-image-metadata-modal__filters-suggest-item"
						onClick={() => commitLastSegment(needle)}
					>
						{sprintf(
							/* translators: %s: new filter label typed by the user */
							__('Add filter “%s”', 'modula-best-grid-gallery'),
							needle
						)}
					</button>
				</div>
			) : null}
		</div>
	);
}
