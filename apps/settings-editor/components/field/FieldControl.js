/**
 * Map form schema control.kind → @wordpress/components inputs.
 */

import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import FilterNameListControl from './FilterNameListControl';
import {
	Button,
	TextControl,
	ToggleControl,
	SelectControl,
	RangeControl,
	TextareaControl,
	Flex,
	FlexItem,
	ColorPicker,
	Dropdown,
} from '@wordpress/components';

function toBool(v) {
	return v === true || v === 1 || v === '1';
}

function isNil(v) {
	return v === null || v === undefined;
}

/** Prefix for select `value` rows (persisted setting stays plain name or "All"). */
const DEFAULT_ACTIVE_FILTER_ROW_PREFIX = '__mbr:';

/**
 * Options for filters.defaultActiveFilter: always includes "All", then one row per non-empty filter line.
 * Row option values use {@link DEFAULT_ACTIVE_FILTER_ROW_PREFIX} + index so duplicate names still appear.
 *
 * @param {unknown}   filtersArr filters.filters
 * @param {unknown}   allLabel   filters.allFilterLabel
 * @param {string}    allFallbackLabel Display for the aggregate "All" control (WP i18n).
 * @return {{ value: string, label: string }[]}
 */
function buildDefaultActiveFilterOptions(filtersArr, allLabel, allFallbackLabel) {
	const raw = Array.isArray(filtersArr) ? filtersArr : [];
	const labelAll =
		allLabel !== null &&
		allLabel !== undefined &&
		String(allLabel).trim() !== ''
			? String(allLabel).trim()
			: allFallbackLabel;
	/** @type {{ value: string, label: string }[]} */
	const opts = [{ value: 'All', label: labelAll }];

	const nameTotals = /** @type {Map<string, number>} */ (new Map());
	for (const f of raw) {
		const s = String(f).trim();
		if (!s) {
			continue;
		}
		nameTotals.set(s, (nameTotals.get(s) ?? 0) + 1);
	}
	const seen = /** @type {Map<string, number>} */ (new Map());

	for (let i = 0; i < raw.length; i++) {
		const s = String(raw[i]).trim();
		if (!s) {
			continue;
		}
		const total = nameTotals.get(s) ?? 1;
		const occ = (seen.get(s) ?? 0) + 1;
		seen.set(s, occ);
		const label =
			total > 1
				? sprintf(
						/* translators: 1: filter name, 2: row occurrence when duplicate names exist */
						__('%1$s (row %2$d)', 'modula-best-grid-gallery'),
						s,
						occ
					)
				: s;
		opts.push({
			value: `${DEFAULT_ACTIVE_FILTER_ROW_PREFIX}${i}`,
			label,
		});
	}
	return opts;
}

/**
 * @param {string} selectValue Value from SelectControl (includes row prefix or "All").
 * @param {unknown} filtersArr
 * @return {string} Persisted `filters.defaultActiveFilter` ("All" or trimmed filter name).
 */
function persistedDefaultFilterFromSelectValue(selectValue, filtersArr) {
	if (
		selectValue === 'All' ||
		String(selectValue).toLowerCase() === 'all'
	) {
		return 'All';
	}
	const raw = Array.isArray(filtersArr) ? filtersArr : [];
	const m = String(selectValue).match(
		new RegExp(`^${DEFAULT_ACTIVE_FILTER_ROW_PREFIX}(\\d+)$`)
	);
	if (m) {
		const idx = parseInt(m[1], 10);
		const cell = raw[idx];
		if (cell !== undefined && cell !== null) {
			return String(cell).trim();
		}
		return '';
	}
	return String(selectValue).trim();
}

/**
 * @param {*} persisted Form value ("All" or filter name).
 * @param {unknown} filtersArr
 * @return {string} SelectControl `value` (All or row-prefixed id).
 */
function selectValueFromPersistedDefaultFilter(persisted, filtersArr) {
	const raw = Array.isArray(filtersArr) ? filtersArr : [];
	const p = isNil(persisted) || persisted === '' ? 'All' : String(persisted);
	if (p.toLowerCase() === 'all') {
		return 'All';
	}
	for (let i = 0; i < raw.length; i++) {
		if (String(raw[i]).trim() === p) {
			return `${DEFAULT_ACTIVE_FILTER_ROW_PREFIX}${i}`;
		}
	}
	return p;
}

/**
 * Keeps `filters.defaultActiveFilter` consistent when the chosen name no longer exists in any row.
 *
 * @param {Object}   props
 * @param {*}        props.value
 * @param {Function} props.onChange
 * @param {boolean}  props.disabled
 * @param {string}   [props.help]
 * @param {{ list: unknown, allLabel: unknown }} props.snap
 * @param {string}   props.allFallback
 */
function DefaultActiveFilterSelectSynced({
	value,
	onChange,
	disabled,
	help,
	snap,
	allFallback,
}) {
	const opts = buildDefaultActiveFilterOptions(
		snap.list,
		snap.allLabel,
		allFallback
	);

	useEffect(() => {
		const raw = Array.isArray(snap.list) ? snap.list : [];
		const names = raw
			.map((x) => String(x).trim())
			.filter((s) => s !== '');
		const v0 = isNil(value) || value === '' ? 'All' : String(value);
		const norm = v0.toLowerCase() === 'all' ? 'All' : v0.trim();
		if (norm === 'All') {
			return;
		}
		if (!names.includes(norm)) {
			onChange('All');
		}
	}, [snap.list, value, onChange]);

	let selectVal = selectValueFromPersistedDefaultFilter(value, snap.list);
	if (!opts.some((o) => o.value === selectVal)) {
		selectVal =
			isNil(value) || value === '' || String(value).toLowerCase() === 'all'
				? 'All'
				: String(value);
	}
	const selectOpts =
		selectVal &&
		selectVal !== 'All' &&
		!opts.some((o) => o.value === selectVal)
			? [...opts, { value: selectVal, label: selectVal }]
			: opts;

	return (
		<SelectControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			value={selectVal}
			options={
				selectOpts.length > 0
					? selectOpts
					: [
							{
								value: '',
								label: __(
									'Add a filter in the list above',
									'modula-best-grid-gallery'
								),
							},
						]
			}
			onChange={(v) =>
				onChange(persistedDefaultFilterFromSelectValue(v, snap.list))
			}
			disabled={disabled}
			help={help}
		/>
	);
}

function DefaultActiveFilterSelectControl({
	value,
	onChange,
	disabled,
	help,
}) {
	const { form } = useGallerySettingsFormBundle();
	const allFallback = __('All', 'modula-best-grid-gallery');
	return (
		<form.Subscribe
			selector={(s) => {
				const list = s.values.filters?.filters;
				return {
					list,
					// Ensures Subscribe updates even if the array reference is reused.
					_listSig: Array.isArray(list)
						? list.map((x, i) => `${i}\u001f${String(x)}`).join('\u001e')
						: '',
					allLabel: s.values.filters?.allFilterLabel,
				};
			}}
		>
			{(snap) => (
				<DefaultActiveFilterSelectSynced
					snap={snap}
					value={value}
					onChange={onChange}
					disabled={disabled}
					help={help}
					allFallback={allFallback}
				/>
			)}
		</form.Subscribe>
	);
}

/**
 * Compact color: swatch opens picker; single hex field (no duplicated full-width picker).
 *
 * @param {Object}   props
 * @param {string}   props.value
 * @param {Function} props.onChange
 * @param {boolean}  props.disabled
 * @param {string}   [props.help]
 */
function CompactColorControl({ value, onChange, disabled, help }) {
	const hex = typeof value === 'string' && value ? value : '#000000';
	const [hexDraft, setHexDraft] = useState(hex);

	useEffect(() => {
		setHexDraft(hex);
	}, [hex]);

	const applyHex = (raw) => {
		const t = String(raw).trim();
		if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(t)) {
			onChange(t);
		}
	};

	return (
		<div className="modula-settings-editor__color-compact-wrap">
			<Flex
				gap={3}
				align="center"
				className="modula-settings-editor__color-compact"
			>
				<FlexItem>
					<Dropdown
						className="modula-settings-editor__color-dropdown-wrap"
						contentClassName="modula-settings-editor__color-dropdown"
						popoverProps={{ placement: 'bottom-start' }}
						renderToggle={({ isOpen, onToggle }) => (
							<Button
								variant="secondary"
								onClick={onToggle}
								aria-expanded={isOpen}
								aria-label={__(
									'Open color picker',
									'modula-best-grid-gallery'
								)}
								disabled={disabled}
								className="modula-settings-editor__color-swatch-btn"
							>
								<span
									className="modula-settings-editor__color-swatch"
									style={{ backgroundColor: hex }}
									aria-hidden
								/>
							</Button>
						)}
						renderContent={() => (
							<div className="modula-settings-editor__color-dropdown-inner">
								<ColorPicker
									color={hex}
									onChange={(c) => onChange(c)}
									enableAlpha={false}
								/>
							</div>
						)}
					/>
				</FlexItem>
				<FlexItem isBlock>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						value={hexDraft}
						onChange={(v) => {
							setHexDraft(v);
							applyHex(v);
						}}
						onBlur={() => setHexDraft(hex)}
						disabled={disabled}
						label={__(
							'Hex color value',
							'modula-best-grid-gallery'
						)}
						hideLabelFromVision
						help={help}
						autoComplete="off"
					/>
				</FlexItem>
			</Flex>
		</div>
	);
}

/**
 * @param {Object}   props
 * @param {Object}   props.field    Form schema field
 * @param {*}        props.value
 * @param {Function} props.onChange
 * @param {boolean}  props.disabled
 */
export default function FieldControl({ field, value, onChange, disabled }) {
	const control = field.control || {};
	const kind = control.kind || 'text';
	const help =
		typeof field.schema?.description === 'string'
			? field.schema.description
			: undefined;

	switch (kind) {
		case 'toggle': {
			const stringOn = control.stringOn;
			const stringOff = control.stringOff;
			if (stringOn !== undefined && stringOff !== undefined) {
				const raw =
					value === '' || isNil(value) ? stringOff : String(value);
				const on = raw === stringOn;
				let labelText = '';
				if (typeof control.toggleLabel === 'string') {
					// eslint-disable-next-line @wordpress/i18n-no-variables -- label strings come from generated form schema
					labelText = __(
						control.toggleLabel,
						'modula-best-grid-gallery'
					);
				}
				return (
					<div className="modula-settings-editor__toggle-end">
						<ToggleControl
							label={labelText}
							checked={on}
							disabled={disabled}
							help={help}
							onChange={(next) =>
								onChange(next ? stringOn : stringOff)
							}
						/>
					</div>
				);
			}
			return (
				<div className="modula-settings-editor__toggle-end">
					<ToggleControl
						label={''}
						checked={toBool(value)}
						disabled={disabled}
						onChange={(next) => onChange(next)}
					/>
				</div>
			);
		}

		case 'text':
			return (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					value={isNil(value) ? '' : String(value)}
					onChange={onChange}
					disabled={disabled}
					help={help}
				/>
			);

		case 'number': {
			const n = isNil(value) || value === '' ? '' : Number(value);
			return (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					type="number"
					value={Number.isFinite(n) ? String(n) : ''}
					onChange={(v) => {
						if (v === '') {
							onChange('');
							return;
						}
						const parsed = parseInt(v, 10);
						onChange(Number.isFinite(parsed) ? parsed : v);
					}}
					disabled={disabled}
					help={help}
				/>
			);
		}

		case 'actionButton': {
			const btnLabel =
				typeof control.buttonLabel === 'string' &&
				control.buttonLabel !== ''
					? control.buttonLabel
					: __('Action', 'modula-best-grid-gallery');
			const hint =
				typeof control.saveFirstMessage === 'string'
					? control.saveFirstMessage
					: '';
			return (
				<div className="modula-settings-editor__action-button-wrap">
					<Button
						variant="secondary"
						type="button"
						disabled={disabled}
						className="modula-settings-editor__action-button"
						data-modula-action={
							typeof control.action === 'string'
								? control.action
								: undefined
						}
						onClick={() => {
							/* Pro classic editor: AJAX via .modula_ajax_button; reserved for future REST/queue. */
						}}
					>
						{btnLabel}
					</Button>
					{hint ? (
						<p className="modula-settings-editor__action-button-hint">
							{hint}
						</p>
					) : null}
				</div>
			);
		}

		case 'range': {
			const min = control.min ?? 0;
			const max = control.max ?? 100;
			const step =
				typeof control.step === 'number' ? control.step : undefined;
			const valueFormat = control.valueFormat;

			let numericValue;
			if (valueFormat === 'px') {
				const raw =
					typeof value === 'string'
						? value.trim()
						: value === null || value === undefined
							? ''
							: String(value);
				const pxMatch =
					typeof raw === 'string'
						? raw.match(/^(-?\d+(?:\.\d+)?)px$/i)
						: null;
				const nFromPx = pxMatch ? parseFloat(pxMatch[1]) : Number.NaN;
				const nBare =
					typeof raw === 'string' && /^\d+$/.test(raw)
						? parseInt(raw, 10)
						: Number.NaN;
				const parsed = Number.isFinite(nFromPx)
					? nFromPx
					: Number.isFinite(nBare)
						? nBare
						: Number.NaN;
				numericValue = Number.isFinite(parsed) ? parsed : min;
			} else {
				numericValue = Number(value);
			}

			let safe = Number.isFinite(numericValue) ? numericValue : min;
			safe = Math.min(max, Math.max(min, safe));

			const emit = (v) => {
				if (valueFormat === 'px') {
					onChange(`${Math.round(v)}px`);
				} else {
					onChange(v);
				}
			};

			return (
				<RangeControl
					label={''}
					value={safe}
					onChange={(v) => emit(v)}
					min={min}
					max={max}
					step={step}
					disabled={disabled}
					help={help}
				/>
			);
		}

		case 'select': {
			const labels = control.optionLabels || {};
			const opts = Array.isArray(control.options)
				? control.options.map((o) => ({
						value: o,
						label: labels[o] ?? o,
					}))
				: [];
			let v = isNil(value) || value === '' ? '' : String(value);
			if (
				v === '' &&
				Array.isArray(control.options) &&
				control.options.includes('default')
			) {
				v = 'default';
			}
			return (
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					value={v}
					options={opts}
					onChange={onChange}
					disabled={disabled}
					help={help}
				/>
			);
		}

		case 'defaultActiveFilterSelect': {
			return (
				<DefaultActiveFilterSelectControl
					value={value}
					onChange={onChange}
					disabled={disabled}
					help={help}
				/>
			);
		}

		case 'hoverEffect': {
			const catalog =
				typeof window !== 'undefined'
					? window.modulaSettingsEditor?.hoverEffects
					: null;
			/** @type {{ value: string, label: string }[]} */
			const opts = [];
			if (catalog && typeof catalog === 'object') {
				for (const [slug, meta] of Object.entries(catalog)) {
					const label =
						meta &&
						typeof meta === 'object' &&
						typeof meta.label === 'string'
							? meta.label
							: slug;
					opts.push({ value: slug, label });
				}
			}
			let v = isNil(value) || value === '' ? '' : String(value);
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
			const sel =
				v && catalog && typeof catalog[v] === 'object'
					? catalog[v]
					: null;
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
									<li>
										{__('Caption', 'modula-best-grid-gallery')}
									</li>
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

		case 'textarea':
			return (
				<TextareaControl
					__next40pxDefaultSize
					value={isNil(value) ? '' : String(value)}
					onChange={onChange}
					disabled={disabled}
					help={help}
				/>
			);

		case 'color': {
			return (
				<div
					className={`modula-settings-editor__color-picker${
						disabled ? ' is-disabled' : ''
					}`}
					aria-disabled={disabled || undefined}
				>
					<CompactColorControl
						value={value}
						onChange={onChange}
						disabled={disabled}
						help={help}
					/>
				</div>
			);
		}

		case 'tuple3': {
			const labels = Array.isArray(control.labels)
				? control.labels
				: ['A', 'B', 'C'];
			const breakpointLabel = (key) => {
				const k = String(key).toLowerCase();
				if (k === 'desktop') {
					return __('Desktop', 'modula-best-grid-gallery');
				}
				if (k === 'tablet') {
					return __('Tablet', 'modula-best-grid-gallery');
				}
				if (k === 'mobile') {
					return __('Mobile', 'modula-best-grid-gallery');
				}
				return String(key);
			};
			const arr = Array.isArray(value) ? [...value] : [0, 0, 0];
			while (arr.length < 3) {
				arr.push(0);
			}
			return (
				<Flex
					gap={2}
					wrap
					className="modula-settings-editor__tuple3-flex"
				>
					{labels.map((label, i) => (
						<FlexItem key={label}>
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={breakpointLabel(label)}
								type="number"
								value={String(arr[i] ?? 0)}
								disabled={disabled}
								onChange={(v) => {
									const next = [...arr];
									const n = parseInt(v, 10);
									next[i] = Number.isFinite(n) ? n : 0;
									onChange(next);
								}}
							/>
						</FlexItem>
					))}
				</Flex>
			);
		}

		case 'dimensions': {
			const fields = Array.isArray(control.fields)
				? control.fields
				: ['width', 'height'];
			const obj =
				value && typeof value === 'object' && !Array.isArray(value)
					? value
					: {};
			const dimLabel = (dk) => {
				if (dk === 'width') {
					return __('Width', 'modula-best-grid-gallery');
				}
				if (dk === 'height') {
					return __('Height', 'modula-best-grid-gallery');
				}
				return dk;
			};
			return (
				<Flex
					gap={3}
					justify="flex-start"
					className="modula-settings-editor__dimensions-flex"
				>
					{fields.map((dk) => (
						<FlexItem key={dk}>
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={dimLabel(dk)}
								type="number"
								value={
									isNil(obj[dk]) || obj[dk] === ''
										? ''
										: String(obj[dk])
								}
								disabled={disabled}
								onChange={(v) => {
									const parsed =
										v === '' ? '' : parseInt(v, 10);
									onChange({
										...obj,
										[dk]: Number.isFinite(parsed)
											? parsed
											: 0,
									});
								}}
							/>
						</FlexItem>
					))}
				</Flex>
			);
		}

		case 'filterNameList': {
			return (
				<FilterNameListControl
					value={value}
					onChange={onChange}
					disabled={disabled}
					help={help}
				/>
			);
		}

		case 'stringList': {
			const lines = Array.isArray(value)
				? value.map((x) => String(x)).join('\n')
				: '';
			const lineHint = __(
				'One value per line.',
				'modula-best-grid-gallery'
			);
			const listHelp = help ? `${help} ${lineHint}` : lineHint;
			return (
				<TextareaControl
					__next40pxDefaultSize
					value={lines}
					onChange={(raw) => {
						const next = raw
							.split('\n')
							.map((s) => s.trim())
							.filter((s) => s !== '');
						onChange(next.length ? next : ['']);
					}}
					disabled={disabled}
					help={listHelp}
				/>
			);
		}

		case 'object': {
			let text;
			try {
				text = isNil(value) ? '' : JSON.stringify(value, null, 2);
			} catch {
				text = '';
			}
			return (
				<TextareaControl
					__next40pxDefaultSize
					value={text}
					onChange={(raw) => {
						try {
							const parsed = JSON.parse(raw || '{}');
							onChange(parsed);
						} catch {
							onChange(raw);
						}
					}}
					disabled={disabled}
					help={__(
						'JSON object (invalid JSON is sent as-is; server may reject).',
						'modula-best-grid-gallery'
					)}
				/>
			);
		}

		default: {
			let fallbackDisplay = '';
			if (!isNil(value)) {
				fallbackDisplay =
					typeof value === 'object'
						? JSON.stringify(value)
						: String(value);
			}
			return (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					value={fallbackDisplay}
					onChange={onChange}
					disabled={disabled}
					help={
						help ||
						sprintf(
							/* translators: %s: control kind */
							__(
								'Fallback text control (kind: %s).',
								'modula-best-grid-gallery'
							),
							kind
						)
					}
				/>
			);
		}
	}
}
