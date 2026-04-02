/**
 * Compact color: swatch opens picker; single hex field (no duplicated full-width picker).
 */

import { __ } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import {
	Button,
	TextControl,
	Flex,
	FlexItem,
	ColorPicker,
	Dropdown,
} from '@wordpress/components';

/**
 * @param {Object}   props
 * @param {string}   props.value
 * @param {Function} props.onChange
 * @param {boolean}  props.disabled
 * @param {string}   [props.help]
 */
export default function CompactColorControl({
	value,
	onChange,
	disabled,
	help,
}) {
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
