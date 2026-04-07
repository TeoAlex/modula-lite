/**
 * Sortable list of gallery filter names (Modula Pro classic `filters` field UI).
 */

import { __, sprintf } from '@wordpress/i18n';
import { Button, TextControl } from '@wordpress/components';
import { Icon, dragHandle, plus, trash } from '@wordpress/icons';

function isNil(v) {
	return v === null || v === undefined;
}

/**
 * @param {Object}   props
 * @param {unknown}  props.value    `filters.filters` — string[]
 * @param {Function} props.onChange
 * @param {boolean}  props.disabled
 * @param {string}   [props.help]
 */
export default function FilterNameListControl({
	value,
	onChange,
	disabled,
	help,
}) {
	const list =
		Array.isArray(value) && value.length > 0
			? value.map((x) => String(x))
			: [''];

	const commit = (next) => {
		const n = next.length > 0 ? next : [''];
		onChange(n);
	};

	const updateAt = (index, raw) => {
		const next = [...list];
		next[index] = raw;
		commit(next);
	};

	const addRow = () => {
		commit([...list, '']);
	};

	const removeAt = (index) => {
		if (list.length <= 1) {
			commit(['']);
			return;
		}
		commit(list.filter((_, j) => j !== index));
	};

	const onDragStart = (e, index) => {
		e.dataTransfer.effectAllowed = 'move';
		e.dataTransfer.setData('text/plain', String(index));
	};

	const onDragOver = (e) => {
		e.preventDefault();
		e.dataTransfer.dropEffect = 'move';
	};

	const onDrop = (e, dropIndex) => {
		e.preventDefault();
		const from = parseInt(e.dataTransfer.getData('text/plain'), 10);
		if (!Number.isFinite(from) || from === dropIndex) {
			return;
		}
		if (
			from < 0 ||
			from >= list.length ||
			dropIndex < 0 ||
			dropIndex >= list.length
		) {
			return;
		}
		const next = [...list];
		const [item] = next.splice(from, 1);
		next.splice(dropIndex, 0, item);
		commit(next);
	};

	return (
		<div className="modula-settings-editor__filter-name-list">
			<div className="modula-settings-editor__filter-name-list-box">
				{list.map((row, i) => (
					<div
						key={i}
						className="modula-settings-editor__filter-name-list-row"
						onDragOver={disabled ? undefined : onDragOver}
						onDrop={disabled ? undefined : (ev) => onDrop(ev, i)}
					>
						<button
							type="button"
							className="modula-settings-editor__filter-name-list-drag"
							aria-label={__(
								'Drag to reorder',
								'modula-best-grid-gallery'
							)}
							disabled={disabled}
							draggable={!disabled}
							onDragStart={(ev) => onDragStart(ev, i)}
						>
							<Icon icon={dragHandle} size={20} />
						</button>
						<div className="modula-settings-editor__filter-name-list-input">
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								value={row}
								onChange={(v) => updateAt(i, v)}
								disabled={disabled}
								hideLabelFromVision
								label={sprintf(
									/* translators: %d: row number (1-based) */
									__(
										'Filter name row %d',
										'modula-best-grid-gallery'
									),
									i + 1
								)}
							/>
						</div>
						<Button
							type="button"
							variant="tertiary"
							icon={trash}
							label={__(
								'Remove filter',
								'modula-best-grid-gallery'
							)}
							className="modula-settings-editor__filter-name-list-remove"
							isDestructive
							disabled={disabled}
							onClick={() => removeAt(i)}
						/>
					</div>
				))}
			</div>
			<Button
				type="button"
				variant="secondary"
				className="modula-settings-editor__filter-name-list-add"
				icon={plus}
				disabled={disabled}
				onClick={addRow}
			>
				{__('Add new filter', 'modula-best-grid-gallery')}
			</Button>
			{!isNil(help) && help !== '' ? (
				<p className="modula-settings-editor__filter-name-list-help">
					{help}
				</p>
			) : null}
		</div>
	);
}
