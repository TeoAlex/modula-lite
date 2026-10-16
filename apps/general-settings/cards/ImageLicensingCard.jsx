import { __ } from '@wordpress/i18n';
import {
	LockedCard,
	Select,
	SettingsCard,
	SettingsGroup,
	SettingsRow,
	TextInput,
	Toggle,
	rowHelpId,
} from 'admin-ui';
import useStateContext from '../context/useStateContext';
import { recordEdit } from '../context/actions';
import { editedOption, withPendingValues } from '../model/settingsPageModel';
import { planLabel, upgradeUrl } from '../page/plan';

// Prefix of the card's control ids.
const ID_PREFIX = 'modula-image-licensing';

/**
 * Fields of a card config by name, combo sub-fields included.
 *
 * @param {Object[]} fields
 * @return {Object} Field by name.
 */
function fieldsByName(fields) {
	return fields
		.flatMap((field) => ('combo' === field.type ? field.fields : [field]))
		.reduce((byName, field) => ({ ...byName, [field.name]: field }), {});
}

/**
 * The option's stored value, from every field the settings class sent (a
 * field added through the tab filter is kept in the whole-option save).
 *
 * @param {Object} fields Fields by name.
 * @return {Object} Whole option value.
 */
function storedValue(fields) {
	return Object.fromEntries(
		Object.entries(fields).map(([name, field]) => [name, field.default])
	);
}

/**
 * The stored flag may be a boolean or a legacy '1' / 1.
 *
 * @param {*} value
 * @return {boolean} Whether it is on.
 */
function isOn(value) {
	return true === value || '1' === value || 1 === value;
}

/**
 * Image licensing (Galleries), rebuilt with admin-ui. Its whole option is
 * recorded as a pending edit on every change.
 *
 * @param {Object} props
 * @param {Object} props.card Projected settings card.
 */
export function ImageLicensingCard({ card }) {
	const { state, dispatch } = useStateContext();
	const { option } = card.config;
	const fields = fieldsByName(card.config.fields || []);
	const stored = storedValue(fields);
	const values = withPendingValues({ [option]: stored }, state.options)[
		option
	];
	const license = values.image_licensing ?? 'none';
	const licenses = (fields.image_licensing?.options || []).map((choice) => ({
		value: choice.value,
		label: choice.name,
	}));
	const update = (name, value) =>
		dispatch(
			recordEdit(
				option,
				editedOption(stored, state.options, option, name, value)
			)
		);

	const rows = (
		<>
			<SettingsRow
				label={__('License', 'modula-best-grid-gallery')}
				controlId={`${ID_PREFIX}-license`}
				help={__(
					'Adds the chosen license, with the author and company, to the gallery’s code, so search engines know how the photos may be reused.',
					'modula-best-grid-gallery'
				)}
			>
				<Select
					id={`${ID_PREFIX}-license`}
					options={licenses}
					value={license}
					onChange={(value) => update('image_licensing', value)}
					aria-describedby={rowHelpId(`${ID_PREFIX}-license`)}
				/>
			</SettingsRow>
			{'none' !== license ? (
				<SettingsGroup
					title={__('License details', 'modula-best-grid-gallery')}
				>
					<SettingsRow
						label={__('Author', 'modula-best-grid-gallery')}
						controlId={`${ID_PREFIX}-author`}
					>
						<TextInput
							id={`${ID_PREFIX}-author`}
							value={values.image_licensing_author ?? ''}
							onChange={(value) =>
								update('image_licensing_author', value)
							}
						/>
					</SettingsRow>
					<SettingsRow
						label={__('Company', 'modula-best-grid-gallery')}
						controlId={`${ID_PREFIX}-company`}
					>
						<TextInput
							id={`${ID_PREFIX}-company`}
							value={values.image_licensing_company ?? ''}
							onChange={(value) =>
								update('image_licensing_company', value)
							}
						/>
					</SettingsRow>
					<SettingsRow
						label={__(
							'Show the license under galleries',
							'modula-best-grid-gallery'
						)}
						controlId={`${ID_PREFIX}-show`}
					>
						<Toggle
							id={`${ID_PREFIX}-show`}
							checked={isOn(values.display_with_description)}
							onChange={(checked) =>
								update('display_with_description', checked)
							}
						/>
					</SettingsRow>
				</SettingsGroup>
			) : null}
		</>
	);
	const title = __('Image licensing', 'modula-best-grid-gallery');

	if (card.locked) {
		return (
			<LockedCard
				title={title}
				plan={planLabel(card.badge)}
				upgradeHref={upgradeUrl(card.id)}
			>
				{rows}
			</LockedCard>
		);
	}

	return <SettingsCard title={title}>{rows}</SettingsCard>;
}
