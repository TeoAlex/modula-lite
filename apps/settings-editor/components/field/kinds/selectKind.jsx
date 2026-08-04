import { SelectControl } from '@wordpress/components';
import { getModulaSettingsEditorConfig } from '../../../config/modulaSettingsEditorConfig';
import { useGallerySettingsFormBundle } from '../../../form/GallerySettingsFormContext';
import { gateLockHint, resolveProGateLock } from '../../../logic/proGateLock';
import { isNil } from '../../../logic/isNil';

/**
 * @param {Object}           ctx
 * @param {Object}           [ctx.field]
 * @param {Object}           ctx.control
 * @param {*}                ctx.value
 * @param {Function}         ctx.onChange
 * @param {boolean}          ctx.disabled
 * @param {string|undefined} ctx.help
 * @param {string|undefined} ctx.galleryType
 */
function renderSelectControl({
	field,
	control,
	value,
	onChange,
	disabled,
	help,
	galleryType,
}) {
	const labels = control.optionLabels || {};
	const gates = control.optionGates || {};
	const editor = getModulaSettingsEditorConfig();
	let optionValues = Array.isArray(control.options)
		? [...control.options]
		: [];
	if (
		field?.groupedPath === 'layout.gridType' &&
		(galleryType === 'uniform-grid' || galleryType === 'fit-grid')
	) {
		optionValues = optionValues.filter((o) => String(o) !== '1');
	}
	const opts = optionValues.map((o, i) => {
		const raw = Array.isArray(labels)
			? labels[i]
			: (labels[o] ?? labels[String(o)]);
		const fallback =
			typeof o === 'string' || typeof o === 'number' ? String(o) : '';
		let label = typeof raw === 'string' && raw !== '' ? raw : fallback;
		const gate = gates[o];
		const { allowed, reason } = resolveProGateLock(gate, editor);
		if (gate && !allowed && reason) {
			const hint = gateLockHint(reason);
			if (hint) {
				label = `${label} — ${hint}`;
			}
		}
		return {
			value: o,
			label,
			disabled: Boolean(gate) && !allowed,
		};
	});
	let v = isNil(value) || value === '' ? '' : String(value);
	if (
		field?.groupedPath === 'layout.gridType' &&
		(galleryType === 'uniform-grid' || galleryType === 'fit-grid') &&
		v === '1'
	) {
		v = '2';
	}
	if (
		v === '' &&
		Array.isArray(control.options) &&
		control.options.includes('default')
	) {
		v = 'default';
	}
	if (
		v === '' &&
		field?.schema?.default !== undefined &&
		field?.schema?.default !== null &&
		field.schema.default !== ''
	) {
		const schemaDefault = String(field.schema.default);
		const optionValues = Array.isArray(control.options)
			? control.options
			: [];
		if (
			optionValues.length === 0 ||
			optionValues.some((o) => String(o) === schemaDefault)
		) {
			v = schemaDefault;
		}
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

/**
 * @param {Object} props
 */
function SelectFieldKind(props) {
	const { form } = useGallerySettingsFormBundle();
	return (
		<form.Subscribe selector={(s) => s.values.general?.type}>
			{(galleryType) => renderSelectControl({ ...props, galleryType })}
		</form.Subscribe>
	);
}

/**
 * @param {Object} props
 */
export function renderSelectKind(props) {
	return <SelectFieldKind {...props} />;
}
