/**
 * Link URL + post search (WP REST) and “open in new tab” checkbox for the image metadata modal.
 */
import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { TextControl, CheckboxControl } from '@wordpress/components';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useWpPostSearchQuery } from '../../query/useWpPostSearchQuery';

const MIN_QUERY = 3;
const SEARCH_DEBOUNCE_MS = 280;

/**
 * @param {Object}            props
 * @param {string}            props.linkValue
 * @param {Function}          props.onLinkChange
 * @param {boolean}           props.targetOn
 * @param {Function}          props.onTargetChange
 * @param {boolean}           props.disabled
 * @param {boolean|undefined} props.hideUrlLabel
 */
function LinkUrlSuggestBlock({
	linkValue,
	onLinkChange,
	targetOn,
	onTargetChange,
	disabled,
	hideUrlLabel,
}) {
	const rootRef = useRef(null);
	const [open, setOpen] = useState(false);

	const q = String(linkValue || '').trim();
	const debouncedQ = useDebouncedValue(q, SEARCH_DEBOUNCE_MS);
	const searchEnabled = open && debouncedQ.length >= MIN_QUERY;
	const { data: searchRows, isFetching } = useWpPostSearchQuery(debouncedQ, {
		enabled: searchEnabled,
	});
	const results = Array.isArray(searchRows) ? searchRows : [];
	const busy = searchEnabled && isFetching;

	useEffect(() => {
		function onDocMouseDown(e) {
			const n = rootRef.current;
			if (n && !n.contains(e.target)) {
				setOpen(false);
			}
		}
		document.addEventListener('mousedown', onDocMouseDown);
		return () => document.removeEventListener('mousedown', onDocMouseDown);
	}, []);

	return (
		<div
			ref={rootRef}
			className="modula-image-metadata-modal__link-url-wrap"
		>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={
					hideUrlLabel
						? ''
						: __('Link URL', 'modula-best-grid-gallery')
				}
				value={linkValue}
				onChange={(v) => onLinkChange(v)}
				onFocus={() => setOpen(true)}
				disabled={disabled}
				autoComplete="off"
			/>
			{open && q.length >= MIN_QUERY ? (
				<div className="modula-image-metadata-modal__link-suggest">
					{busy ? (
						<p className="modula-image-metadata-modal__link-suggest-hint">
							{__('Searching…', 'modula-best-grid-gallery')}
						</p>
					) : null}
					{!busy && results.length === 0 ? (
						<p className="modula-image-metadata-modal__link-suggest-hint">
							{__('No posts found.', 'modula-best-grid-gallery')}
						</p>
					) : null}
					<ul className="modula-image-metadata-modal__link-suggest-list">
						{results.map((row) => {
							const url =
								typeof row.url === 'string' ? row.url : '';
							const title =
								typeof row.title === 'string' ? row.title : url;
							if (!url) {
								return null;
							}
							return (
								<li key={String(row.id)}>
									<button
										type="button"
										className="modula-image-metadata-modal__link-suggest-item"
										onClick={() => {
											onLinkChange(url);
											setOpen(false);
										}}
									>
										<span className="modula-image-metadata-modal__link-suggest-title">
											{title}
										</span>
										<span className="modula-image-metadata-modal__link-suggest-sub">
											{url}
										</span>
									</button>
								</li>
							);
						})}
					</ul>
				</div>
			) : null}
			<div className="modula-image-metadata-modal__link-newtab">
				<CheckboxControl
					__nextHasNoMarginBottom
					label={__(
						'Open link in a new browser tab',
						'modula-best-grid-gallery'
					)}
					checked={targetOn}
					disabled={disabled}
					onChange={(checked) => onTargetChange(checked ? '1' : '0')}
				/>
			</div>
		</div>
	);
}

/**
 * @param {Object}                                                   props
 * @param {import('@tanstack/react-form').ReactFormExtendedApi<any>} props.form
 * @param {boolean}                                                  props.disabled
 * @param {boolean|undefined}                                        props.hideUrlLabel Omit TextControl label (row label is “Link URL”).
 */
export default function ImageMetadataLinkUrlRow({
	form,
	disabled,
	hideUrlLabel = false,
}) {
	return (
		<form.Field name="link">
			{(linkField) => (
				<form.Field name="target">
					{(targetField) => (
						<LinkUrlSuggestBlock
							linkValue={linkField.state.value}
							onLinkChange={linkField.handleChange}
							targetOn={
								String(targetField.state.value || '0') === '1'
							}
							onTargetChange={targetField.handleChange}
							disabled={disabled}
							hideUrlLabel={hideUrlLabel}
						/>
					)}
				</form.Field>
			)}
		</form.Field>
	);
}
