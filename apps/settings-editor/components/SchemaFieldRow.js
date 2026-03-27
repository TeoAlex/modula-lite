/**
 * Single schema field bound to TanStack Form via dotted name (group.key).
 */

import { __, sprintf } from '@wordpress/i18n';
import { Tooltip } from '@wordpress/components';
import { Icon, info } from '@wordpress/icons';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { validateFieldValue } from '../logic/validateFieldValue';
import { humanizeKey } from '../logic/humanizeKey';
import FieldControl from './field/FieldControl';
import SpeedupHelpBlurb from './SpeedupHelpBlurb';

/**
 * Internal path (e.g. layout.gutter) in a tooltip on an info icon — keeps labels compact.
 *
 * @param {Object} props
 * @param {string} props.path
 */
function FieldPathInfoTip({ path }) {
	if (!path || typeof path !== 'string') {
		return null;
	}
	const tipLabel = sprintf(
		/* translators: %s: dotted settings path */
		__('Field path: %s', 'modula-best-grid-gallery'),
		path
	);
	return (
		<Tooltip text={path} delay={0} hideOnClick={false}>
			<button
				type="button"
				className="modula-settings-editor__field-path-tip"
				aria-label={tipLabel}
				title={path}
			>
				<Icon icon={info} size={16} />
			</button>
		</Tooltip>
	);
}

/**
 * @param {Object}             props
 * @param {string}             props.groupKey
 * @param {Object}             props.field
 * @param {boolean}            props.disabled
 * @param {'default'|'inline'} [props.variant]            inline = cell inside a composite row
 * @param {boolean}            [props.hierarchicalIndent] Child field under a collapsible group
 */
export default function SchemaFieldRow({
	groupKey,
	field,
	disabled,
	variant = 'default',
	hierarchicalIndent = false,
}) {
	const { form } = useGallerySettingsFormBundle();
	const fieldName = `${groupKey}.${field.groupedKey}`;
	const label =
		typeof field.editorLabel === 'string' && field.editorLabel !== ''
			? field.editorLabel
			: humanizeKey(field.groupedKey);

	const indentLegacy = hierarchicalIndent;
	const compactStack = Boolean(field.editorUi?.compactStack);

	if (field.control?.kind === 'heading') {
		const compactHeading = Boolean(field.editorUi?.compactHeading);
		return (
			<div
				className={`modula-settings-editor__field-row modula-settings-editor__field-row--section-heading${
					compactHeading
						? ' modula-settings-editor__field-row--compact-heading'
						: ''
				}${disabled ? ' modula-settings-editor__field-row--locked' : ''}`}
			>
				<form.Field name={fieldName}>
					{() => (
						<div className="modula-settings-editor__section-heading-inner">
							<span className="modula-settings-editor__section-heading-label">
								{label}
							</span>
							<FieldPathInfoTip path={field.groupedPath} />
						</div>
					)}
				</form.Field>
			</div>
		);
	}

	if (field.control?.kind === 'speedupHelp') {
		return (
			<div className="modula-settings-editor__field-row modula-settings-editor__field-row--help-only">
				<SpeedupHelpBlurb />
			</div>
		);
	}

	const controlBlock = (
		<form.Field
			name={fieldName}
			validators={{
				onChange: ({ value: v }) => {
					const r = validateFieldValue(field, v);
					return r.valid ? undefined : r.message;
				},
			}}
		>
			{(fieldApi) => (
				<>
					<div id={`modula-field-${field.groupedPath}`}>
						<FieldControl
							field={field}
							value={fieldApi.state.value}
							onChange={(v) => fieldApi.handleChange(v)}
							disabled={disabled}
						/>
					</div>
					{fieldApi.state.meta.isTouched &&
						fieldApi.state.meta.errors?.length > 0 && (
							<p
								className="modula-settings-editor__field-error"
								role="alert"
							>
								{fieldApi.state.meta.errors[0]}
							</p>
						)}
				</>
			)}
		</form.Field>
	);

	if (field.editorHideRowLabel && variant === 'default') {
		return (
			<div
				className={`modula-settings-editor__field-row modula-settings-editor__field-row--full-width${
					disabled ? ' modula-settings-editor__field-row--locked' : ''
				}`}
			>
				<div className="modula-settings-editor__field-control-col modula-settings-editor__field-control-col--span-all">
					{controlBlock}
				</div>
			</div>
		);
	}

	if (variant === 'inline') {
		return (
			<div
				className={`modula-settings-editor__inline-field${
					indentLegacy
						? ' modula-settings-editor__inline-field--hierarchy'
						: ''
				}`}
			>
				<div className="modula-settings-editor__inline-field-label-line">
					<span className="modula-settings-editor__field-label-with-tip">
						<label
							className="modula-settings-editor__inline-field-label"
							htmlFor={`modula-field-${field.groupedPath}`}
						>
							{label}
						</label>
						<FieldPathInfoTip path={field.groupedPath} />
					</span>
				</div>
				<div className="modula-settings-editor__inline-field-control">
					{controlBlock}
				</div>
			</div>
		);
	}

	const isToggleRow = field.control?.kind === 'toggle';

	return (
		<div
			className={`modula-settings-editor__field-row${
				disabled ? ' modula-settings-editor__field-row--locked' : ''
			}${indentLegacy ? ' modula-settings-editor__field-row--hierarchy' : ''}${
				compactStack ? ' modula-settings-editor__field-row--compact-stack' : ''
			}${isToggleRow ? ' modula-settings-editor__field-row--toggle' : ''}`}
		>
			<div className="modula-settings-editor__field-label-col">
				<div className="modula-settings-editor__field-label-line">
					<span className="modula-settings-editor__field-label-with-tip">
						<label
							className="modula-settings-editor__field-label"
							htmlFor={`modula-field-${field.groupedPath}`}
						>
							{label}
						</label>
						<FieldPathInfoTip path={field.groupedPath} />
					</span>
				</div>
			</div>
			<div className="modula-settings-editor__field-control-col">
				{controlBlock}
			</div>
		</div>
	);
}
