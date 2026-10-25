/**
 * A filter name list (`filters.filters`) as chips (rename, count, remove),
 * then a "New filter" field and Add (canvas), in the gallery editor and the
 * Albums editor. Each editor counts what carries each filter and says what
 * happens to its items when names are removed or a rename ends.
 *
 * Styles: `styles/_filter-name-list.scss`.
 */

import { __, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { Button, Chip, TextInput } from 'admin-ui';

/**
 * @param {unknown} value
 * @return {string[]} The list's rows, as text.
 */
function normalizeFilterList(value) {
	if (!Array.isArray(value)) {
		return [];
	}
	return value.map((x) => String(x));
}

/**
 * @param {string[]} list
 * @return {string[]} Trimmed, non-empty names.
 */
function filterNames(list) {
	return list.map((row) => row.trim()).filter(Boolean);
}

/**
 * @param {Object}                                  props
 * @param {unknown}                                 props.value            `filters.filters` — string[]
 * @param {Function}                                props.onChange
 * @param {boolean}                                 props.disabled
 * @param {string}                                  [props.help]
 * @param {Map<string, number>}                     props.usageByFilter    How many items carry each name.
 * @param {string}                                  props.listLabel        Names the chip list.
 * @param {(name: string, count: number) => string} props.renameLabel      Names a chip's rename button.
 * @param {(removedNames: string[]) => void}        [props.onNamesRemoved] Names removed from the list (a chip's ×).
 * @param {() => void}                              [props.onRenameDone]   A chip's rename ended (blur or Enter).
 */
export default function FilterNameListControl({
	value,
	onChange,
	disabled,
	help,
	usageByFilter,
	listLabel,
	renameLabel,
	onNamesRemoved,
	onRenameDone,
}) {
	const list = normalizeFilterList(value);
	const hasFilters = list.length > 0;
	const [editingIndex, setEditingIndex] = useState(
		/** @type {number|null} */ (null)
	);
	const [draft, setDraft] = useState('');

	const commit = (next, { notifyRemoved = true } = {}) => {
		const normalized = normalizeFilterList(next);
		const nextNames = filterNames(normalized);
		const removedNames = filterNames(list).filter(
			(name) => !nextNames.includes(name)
		);

		onChange(normalized.length === 0 ? [] : normalized);

		if (notifyRemoved && removedNames.length > 0 && onNamesRemoved) {
			onNamesRemoved(removedNames);
		}
	};

	const endRename = () => {
		setEditingIndex(null);
		if (onRenameDone) {
			onRenameDone();
		}
	};

	const updateAt = (index, raw) => {
		const next = [...list];
		next[index] = raw;
		commit(next, { notifyRemoved: false });
	};

	// A blank or repeated name cannot be added: Add stays disabled and the
	// draft stays to fix.
	const draftName = draft.trim();
	const canAddDraft =
		draftName !== '' && !filterNames(list).includes(draftName);
	const addDraft = () => {
		if (!canAddDraft) {
			return;
		}
		commit([...list, draftName], { notifyRemoved: false });
		setDraft('');
	};

	const removeAt = (index) => {
		if (editingIndex === index) {
			setEditingIndex(null);
		} else if (editingIndex !== null && editingIndex > index) {
			setEditingIndex(editingIndex - 1);
		}
		commit(list.filter((_, j) => j !== index));
	};

	// The field's help lives in the row's ⓘ tip (canvas); only an explicit
	// `help` shows under the chips.
	const helperText = typeof help === 'string' ? help.trim() : '';

	return (
		<div className="modula-settings-editor__filter-name-list modula-settings-editor__filter-name-list--chips">
			{hasFilters ? (
				<div
					className="modula-settings-editor__filter-name-list-chips"
					role="list"
					aria-label={listLabel}
				>
					{list.map((row, i) => {
						const label = String(row).trim();
						const count = label
							? (usageByFilter.get(label) ?? 0)
							: 0;
						const isEditing = editingIndex === i;

						if (isEditing) {
							return (
								<div
									key={`filter-edit-${i}`}
									className="modula-settings-editor__filter-name-list-chip-edit"
									role="listitem"
								>
									<TextInput
										value={row}
										disabled={disabled}
										// Focus follows the click on the chip into its rename field.
										// eslint-disable-next-line jsx-a11y/no-autofocus
										autoFocus
										aria-label={__(
											'Filter name',
											'modula-best-grid-gallery'
										)}
										placeholder={__(
											'Filter name',
											'modula-best-grid-gallery'
										)}
										onChange={(v) => updateAt(i, v)}
										onBlur={endRename}
										onKeyDown={(event) => {
											if (event.key === 'Enter') {
												event.preventDefault();
												endRename();
											}
											if (event.key === 'Escape') {
												event.preventDefault();
												setEditingIndex(null);
											}
										}}
									/>
								</div>
							);
						}

						const chipName =
							label ||
							__('Filter name', 'modula-best-grid-gallery');
						return (
							<span
								key={`filter-chip-${i}`}
								className="modula-settings-editor__filter-name-list-chip-wrap"
								role="listitem"
							>
								<Chip
									className="modula-settings-editor__filter-name-list-chip"
									disabled={disabled}
									removeLabel={
										label
											? sprintf(
													/* translators: %s: filter label */
													__(
														'Remove filter %s',
														'modula-best-grid-gallery'
													),
													label
												)
											: __(
													'Remove filter',
													'modula-best-grid-gallery'
												)
									}
									onRemove={
										disabled ? undefined : () => removeAt(i)
									}
								>
									<button
										type="button"
										className="modula-settings-editor__filter-name-list-chip-edit"
										disabled={disabled}
										aria-label={renameLabel(
											chipName,
											count
										)}
										onClick={() => setEditingIndex(i)}
									>
										{chipName}
										<span
											className="modula-settings-editor__filter-name-list-chip-count"
											aria-hidden="true"
										>
											{count}
										</span>
									</button>
								</Chip>
							</span>
						);
					})}
				</div>
			) : null}
			{/* Not a <form>: both editors already sit in WP's post form. */}
			<div className="modula-settings-editor__filter-name-list-add">
				<TextInput
					value={draft}
					disabled={disabled}
					aria-label={__(
						'New filter name',
						'modula-best-grid-gallery'
					)}
					placeholder={__('New filter', 'modula-best-grid-gallery')}
					onChange={setDraft}
					onKeyDown={(event) => {
						if (event.key === 'Enter') {
							event.preventDefault();
							addDraft();
						}
					}}
				/>
				<Button disabled={disabled || !canAddDraft} onClick={addDraft}>
					{__('Add', 'modula-best-grid-gallery')}
				</Button>
			</div>
			{helperText ? (
				<p className="modula-settings-editor__filter-name-list-help">
					{helperText}
				</p>
			) : null}
		</div>
	);
}
