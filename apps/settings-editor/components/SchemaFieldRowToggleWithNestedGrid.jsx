/**
 * Toggle row with drill-in chevron: toggle updates value; arrow opens nested sidebar frame.
 */
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { Icon, chevronRight } from '@wordpress/icons';
import FieldControl from './field/FieldControl';
import EditorUpsellBlurb from './EditorUpsellBlurb';
import { useTakeoverSidebarStack } from '../context/TakeoverSidebarStackContext';

/**
 * @param {Object}                              props
 * @param {Object}                              props.form
 * @param {string}                              props.fieldName
 * @param {Object}                              props.field
 * @param {Object}                              props.fieldValidators
 * @param {boolean}                             props.controlDisabled
 * @param {function(object): function(*): void} props.makeOnChange
 * @param {Object|null}                         props.schemaObj
 * @param {boolean}                             props.isPro
 * @param {{ blocked: boolean }}                props.extensionUpsellBarrier
 * @param {{ title: string, groupedPaths: string[] }} props.sidebarNestedPanel
 */
export default function SchemaFieldRowToggleWithNestedGrid({
	form,
	fieldName,
	field,
	fieldValidators,
	controlDisabled,
	makeOnChange,
	schemaObj,
	isPro,
	extensionUpsellBarrier,
	sidebarNestedPanel,
}) {
	const { pushFrame } = useTakeoverSidebarStack();
	const fieldForToggle = {
		...field,
		control: { ...field.control, kind: 'toggle' },
	};

	const onDrillIn = () => {
		pushFrame({
			title: sidebarNestedPanel.title,
			groupedPaths: sidebarNestedPanel.groupedPaths,
		});
	};

	return (
		<form.Field name={fieldName} validators={fieldValidators}>
			{(fieldApi) => {
				const err =
					fieldApi.state.meta.isTouched &&
					fieldApi.state.meta.errors?.length > 0
						? fieldApi.state.meta.errors[0]
						: null;
				const showFoot =
					Boolean(err) ||
					(schemaObj &&
						schemaObj.editorLightboxLiteUpsell &&
						(!isPro || extensionUpsellBarrier.blocked));
				return (
					<div className="modula-settings-editor__field-toggle-grid-bridge modula-settings-editor__field-toggle-grid-bridge--with-drill">
						<div className="modula-settings-editor__field-toggle-drill-row">
							<div className="modula-settings-editor__field-control-col modula-settings-editor__field-control-col--toggle-inline">
								<div id={`modula-field-${field.groupedPath}`}>
									<FieldControl
										field={fieldForToggle}
										value={fieldApi.state.value}
										onChange={makeOnChange(fieldApi)}
										disabled={controlDisabled}
									/>
								</div>
							</div>
							<div className="modula-settings-editor__field-toggle-drill-actions">
								<Button
									type="button"
									variant="tertiary"
									className="modula-settings-editor__field-toggle-drill-btn"
									onClick={(e) => {
										e.preventDefault();
										e.stopPropagation();
										onDrillIn();
									}}
									aria-label={__(
										'Open related settings',
										'modula-best-grid-gallery'
									)}
								>
									<Icon
										icon={chevronRight}
										size={22}
										aria-hidden="true"
									/>
								</Button>
							</div>
						</div>
						{showFoot ? (
							<div className="modula-settings-editor__field-toggle-foot">
								<EditorUpsellBlurb field={field} />
								{err ? (
									<p
										className="modula-settings-editor__field-error"
										role="alert"
									>
										{err}
									</p>
								) : null}
							</div>
						) : null}
					</div>
				);
			}}
		</form.Field>
	);
}
