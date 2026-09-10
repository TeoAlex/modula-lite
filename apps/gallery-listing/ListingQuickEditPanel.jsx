import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, SelectControl, TextControl } from '@wordpress/components';
import { Icon, external, lock } from '@wordpress/icons';
import {
	isAllowedListingRowPostDocumentStatus,
	listingRowToPostDocumentSeed,
} from './listingRowPostDocument';
import { decodeListingTitle } from './listingRowToFields';

const STATUS_OPTIONS = [
	{
		label: __('Published', 'modula-best-grid-gallery'),
		value: 'publish',
	},
	{
		label: __('Draft', 'modula-best-grid-gallery'),
		value: 'draft',
	},
	{
		label: __('Private', 'modula-best-grid-gallery'),
		value: 'private',
	},
];

/**
 * @param {string} title
 * @return {string}
 */
function titleForQuickEditInput(title) {
	if (typeof title !== 'string' || title.trim() === '') {
		return '';
	}
	return decodeListingTitle(title);
}

/**
 * @param {Object} item
 * @return {{ title: string, status: string, slug: string, permalinkPrefix: string, permalinkSuffix: string, viewUrl: string }}
 */
function seedFromItem(item) {
	const seed = listingRowToPostDocumentSeed(item);
	const status = isAllowedListingRowPostDocumentStatus(seed.status)
		? seed.status
		: 'draft';
	return {
		title: titleForQuickEditInput(seed.title),
		status,
		slug: seed.slug,
		permalinkPrefix: seed.permalinkPrefix,
		permalinkSuffix: seed.permalinkSuffix,
		viewUrl: seed.viewUrl,
	};
}

/**
 * Quick edit (listing) inline expand-in-row panel.
 *
 * @param {Object} props
 * @param {Object} props.item
 * @param {(document: { title: string, status: string, slug: string }) => Promise<unknown>} props.onSave
 * @param {() => void} props.onCancel
 * @param {boolean} [props.isBusy]
 */
export function ListingQuickEditPanel({
	item,
	onSave,
	onCancel,
	isBusy = false,
}) {
	const [form, setForm] = useState(() => seedFromItem(item));
	const [errorMessage, setErrorMessage] = useState(
		/** @type {string|null} */ (null)
	);

	useEffect(() => {
		setForm(seedFromItem(item));
		setErrorMessage(null);
	}, [item]);

	const showViewLink = form.status === 'publish' && Boolean(form.viewUrl);

	const handleSave = async (event) => {
		event.preventDefault();
		if (isBusy) {
			return;
		}
		setErrorMessage(null);
		try {
			await onSave({
				title: form.title,
				status: form.status,
				slug: form.slug,
			});
		} catch (e) {
			setErrorMessage(
				e?.message ||
					__('Could not save changes.', 'modula-best-grid-gallery')
			);
		}
	};

	return (
		<form
			className="modula-gallery-listing__quick-edit"
			onSubmit={handleSave}
			onClick={(event) => event.stopPropagation()}
			onMouseDown={(event) => event.stopPropagation()}
		>
			<div className="modula-gallery-listing__quick-edit-header">
				<strong className="modula-gallery-listing__quick-edit-heading">
					{__('Quick Edit', 'modula-best-grid-gallery')}
				</strong>
			</div>
			<div className="modula-gallery-listing__quick-edit-fields">
				<TextControl
					label={__('Title', 'modula-best-grid-gallery')}
					value={form.title}
					onChange={(title) =>
						setForm((prev) => ({ ...prev, title }))
					}
					disabled={isBusy}
					__nextHasNoMarginBottom
					__next40pxDefaultSize
				/>
				<div className="modula-gallery-listing__quick-edit-status">
					<SelectControl
						label={__('Status', 'modula-best-grid-gallery')}
						value={form.status}
						options={STATUS_OPTIONS}
						onChange={(status) =>
							setForm((prev) => ({ ...prev, status }))
						}
						disabled={isBusy}
						__nextHasNoMarginBottom
						__next40pxDefaultSize
					/>
					{item?.hasPassword ? (
						<span className="modula-gallery-listing__quick-edit-password-hint">
							<Icon
								className="modula-gallery-listing__password-hint-icon"
								icon={lock}
								size={14}
							/>
							{__('Password', 'modula-best-grid-gallery')}
						</span>
					) : null}
				</div>
				<div className="modula-gallery-listing__quick-edit-permalink">
					<span className="modula-gallery-listing__quick-edit-permalink-label">
						{__('Permalink', 'modula-best-grid-gallery')}
					</span>
					<div className="modula-gallery-listing__quick-edit-permalink-row">
						{form.permalinkPrefix ? (
							<span className="modula-gallery-listing__quick-edit-permalink-prefix">
								{form.permalinkPrefix}
							</span>
						) : null}
						<input
							className="modula-gallery-listing__quick-edit-slug"
							type="text"
							value={form.slug}
							onChange={(event) =>
								setForm((prev) => ({
									...prev,
									slug: event.target.value,
								}))
							}
							disabled={isBusy}
							aria-label={__('Slug', 'modula-best-grid-gallery')}
						/>
						{form.permalinkSuffix ? (
							<span className="modula-gallery-listing__quick-edit-permalink-suffix">
								{form.permalinkSuffix}
							</span>
						) : null}
						{showViewLink ? (
							<a
								className="modula-gallery-listing__quick-edit-view"
								href={form.viewUrl}
								target="_blank"
								rel="noopener noreferrer"
							>
								<Icon icon={external} size={16} />
								<span>
									{__('View', 'modula-best-grid-gallery')}
								</span>
							</a>
						) : null}
					</div>
				</div>
			</div>
			{errorMessage ? (
				<p
					className="modula-gallery-listing__quick-edit-error"
					role="alert"
				>
					{errorMessage}
				</p>
			) : null}
			<div className="modula-gallery-listing__quick-edit-actions">
				<Button
					variant="primary"
					type="submit"
					isBusy={isBusy}
					disabled={isBusy}
				>
					{__('Update', 'modula-best-grid-gallery')}
				</Button>
				<Button
					variant="tertiary"
					type="button"
					onClick={onCancel}
					disabled={isBusy}
				>
					{__('Cancel', 'modula-best-grid-gallery')}
				</Button>
			</div>
		</form>
	);
}
