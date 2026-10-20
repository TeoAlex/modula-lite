/**
 * The per-device switch of a responsive setting (Desktop / Tablet / Mobile)
 * as admin-ui's icon Segmented. The chosen device is the caller's local
 * state: it picks which value is edited and never follows the preview
 * device (spec "Kept as today").
 */
import { __ } from '@wordpress/i18n';
import { DesktopIcon, PhoneIcon, Segmented, TabletIcon } from 'admin-ui';

const DEVICE_ICONS = {
	desktop: <DesktopIcon />,
	tablet: <TabletIcon />,
	mobile: <PhoneIcon />,
};

/**
 * @param {string} key
 * @return {string} Device name.
 */
export function deviceLabel(key) {
	switch (String(key).toLowerCase()) {
		case 'desktop':
			return __('Desktop', 'modula-best-grid-gallery');
		case 'tablet':
			return __('Tablet', 'modula-best-grid-gallery');
		case 'mobile':
			return __('Mobile', 'modula-best-grid-gallery');
		default:
			return String(key);
	}
}

/**
 * @param {Object}                                 props
 * @param {Array<{ value: string, label: string }>} props.devices  Device keys and names; a key without an icon shows its name.
 * @param {string}                                 props.value
 * @param {Function}                               props.onChange Receives the device key.
 * @param {string}                                 props.label    Group name ("Gutter").
 * @param {boolean}                                [props.disabled]
 */
export default function DeviceSwitch({
	devices,
	value,
	onChange,
	label,
	disabled = false,
}) {
	const options = devices.map((device) => ({
		value: device.value,
		label: device.label,
		...(DEVICE_ICONS[device.value]
			? { icon: DEVICE_ICONS[device.value] }
			: {}),
	}));

	return (
		<Segmented
			className="modula-settings-editor__device-switch"
			aria-label={label}
			options={options}
			value={value}
			onChange={onChange}
			disabled={disabled}
		/>
	);
}
