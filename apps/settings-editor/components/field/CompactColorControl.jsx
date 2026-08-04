/**
 * Compact color: swatch opens picker; hex field optional (default row) or inside popover (swatch row).
 */

import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import {
	Button,
	TextControl,
	Flex,
	FlexItem,
	ColorPicker,
	Dropdown,
} from '@wordpress/components';

/** Above `.modula-gallery-modal` (z-index: 1_000_000); popover is portaled to `body`. */
const COLOR_DROPDOWN_POPOVER_Z_INDEX = 1_000_001;

/**
 * @param {'bottom-end'|'bottom-start'} placement
 */
function colorDropdownPopoverProps(placement) {
	return {
		placement,
		style: { zIndex: COLOR_DROPDOWN_POPOVER_Z_INDEX },
	};
}

/**
 * @param {Object}        props
 * @param {string}        props.value
 * @param {Function}      props.onChange
 * @param {boolean}       props.disabled
 * @param {'default'|'swatch'} [props.variant]  swatch = circle only, hex in popover
 */
export default function CompactColorControl({
	value,
	onChange,
	disabled,
	variant = 'default',
}) {
	const hex = typeof value === 'string' && value ? value : '#000000';
	const [hexDraft, setHexDraft] = useState(hex);
	const [prevHex, setPrevHex] = useState(hex);
	if (hex !== prevHex) {
		setPrevHex(hex);
		setHexDraft(hex);
	}

	const applyHex = (raw) => {
		const t = String(raw).trim();
		if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(t)) {
			onChange(t);
		}
	};

	const isSwatch = variant === 'swatch';

	const dropdownInner = (
		<div className="modula-settings-editor__color-dropdown-inner">
			<ColorPicker
				color={hex}
				onChange={(c) => onChange(c)}
				enableAlpha={false}
			/>
			{isSwatch ? (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					className="modula-settings-editor__color-dropdown-hex"
					value={hexDraft}
					onChange={(v) => {
						setHexDraft(v);
						applyHex(v);
					}}
					onBlur={() => setHexDraft(hex)}
					disabled={disabled}
					label={__('Hex', 'modula-best-grid-gallery')}
					hideLabelFromVision
					autoComplete="off"
				/>
			) : null}
		</div>
	);

	const swatchToggle = ({ isOpen, onToggle }) => (
		<Button
			variant="secondary"
			onClick={onToggle}
			aria-expanded={isOpen}
			aria-label={__('Open color picker', 'modula-best-grid-gallery')}
			disabled={disabled}
			className={`modula-settings-editor__color-swatch-btn${
				isSwatch
					? ' modula-settings-editor__color-swatch-btn--circle'
					: ''
			}`}
		>
			<span
				className="modula-settings-editor__color-swatch"
				style={{ backgroundColor: hex }}
				aria-hidden
			/>
		</Button>
	);

	if (isSwatch) {
		return (
			<div className="modula-settings-editor__color-compact-wrap modula-settings-editor__color-compact-wrap--swatch">
				<Dropdown
					className="modula-settings-editor__color-dropdown-wrap"
					contentClassName="modula-settings-editor__color-dropdown"
					focusOnMount={false}
					popoverProps={colorDropdownPopoverProps('bottom-end')}
					renderToggle={swatchToggle}
					renderContent={() => dropdownInner}
				/>
			</div>
		);
	}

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
						focusOnMount={false}
						popoverProps={colorDropdownPopoverProps('bottom-start')}
						renderToggle={swatchToggle}
						renderContent={() => dropdownInner}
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
						autoComplete="off"
					/>
				</FlexItem>
			</Flex>
		</div>
	);
}
