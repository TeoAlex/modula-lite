import { decodeEntities } from '@wordpress/html-entities';
import { __, sprintf } from '@wordpress/i18n';
import {
	SettingsRow,
	Textarea,
	TokenPicker,
	Toggle,
	rowHelpId,
} from 'admin-ui';
import { conditionsMet, storedBoolean } from '../model/settingsPageModel';
import { CardFrame } from '../page/CardFrame';
import { LegacyCard } from '../page/LegacyCard';
import { useCardValues } from '../page/useCardValues';
import { chosenPostIds } from './postPicker';
import { usePostPicker } from './usePostPicker';

const ID_PREFIX = 'modula-image-guardian';

/**
 * Pro's help text; Pro escapes it as HTML, so decode it for React text.
 *
 * @param {Object} field Config field.
 * @return {string|null} Help, or null when the field has none.
 */
function fieldHelp(field) {
	return field.description ? decodeEntities(field.description) : null;
}

/**
 * @typedef {Object} FieldRowProps
 * @property {Object}   field    Pro's config field.
 * @property {*}        value    Its current value.
 * @property {Function} onChange Receives the new value.
 * @property {string}   id       Control id.
 */

/**
 * @param {FieldRowProps} props
 */
function ToggleRow({ field, value, onChange, id }) {
	const help = fieldHelp(field);

	return (
		<SettingsRow label={field.label} controlId={id} help={help}>
			<Toggle
				id={id}
				checked={storedBoolean(value)}
				onChange={onChange}
				aria-describedby={help ? rowHelpId(id) : undefined}
			/>
		</SettingsRow>
	);
}

/**
 * @param {FieldRowProps} props
 */
function TextareaRow({ field, value, onChange, id }) {
	const help = fieldHelp(field);

	return (
		<SettingsRow label={field.label} controlId={id} help={help} stacked>
			<Textarea
				id={id}
				rows={3}
				value={'string' === typeof value ? value : ''}
				onChange={onChange}
				aria-describedby={help ? rowHelpId(id) : undefined}
			/>
		</SettingsRow>
	);
}

/**
 * @param {FieldRowProps} props
 */
function PostPickerRow({ field, value, onChange, id }) {
	const help = fieldHelp(field);
	const ids = chosenPostIds(value);
	const picker = usePostPicker({ ids, items: field.items });

	return (
		<SettingsRow label={field.label} controlId={id} help={help} stacked>
			<TokenPicker
				id={id}
				tokens={picker.tokens}
				onRemove={(removed) =>
					onChange(ids.filter((postId) => postId !== removed))
				}
				query={picker.query}
				onQueryChange={picker.setQuery}
				suggestions={picker.suggestions}
				onPick={(option) => {
					picker.remember(option);
					onChange([...ids, option.value]);
				}}
				status={picker.status}
				placeholder={__(
					'Search posts and pages',
					'modula-best-grid-gallery'
				)}
				removeLabel={(label) =>
					/* translators: %s: post or page title. */
					sprintf(__('Remove %s', 'modula-best-grid-gallery'), label)
				}
				aria-describedby={help ? rowHelpId(id) : undefined}
			/>
		</SettingsRow>
	);
}

/**
 * The row for each field kind Pro's Image Guardian card sends.
 */
const FIELD_ROWS = {
	toggle: ToggleRow,
	textarea: TextareaRow,
	post_picker: PostPickerRow,
};

/**
 * @param {Object} field
 * @return {boolean} Whether this card can draw the field.
 */
function isKnownField(field) {
	return Boolean(field.name) && Object.hasOwn(FIELD_ROWS, field.type);
}

/**
 * Image Guardian (Pro, no design): Pro's site-wide protection fields, with
 * Pro's labels and help. A field shows while its conditions hold (the other
 * fields need "Protect the whole site" on). If Pro sends a field kind this
 * card does not know, the legacy form renders the card.
 *
 * @param {Object} props
 * @param {Object} props.card Projected settings card.
 */
export function ImageGuardianCard({ card }) {
	const { values, setValue } = useCardValues(card);
	const fields = card.config.fields || [];

	if (0 === fields.length || !fields.every(isKnownField)) {
		return <LegacyCard card={card} />;
	}

	return (
		<CardFrame
			card={card}
			title={__('Image Guardian', 'modula-best-grid-gallery')}
		>
			{fields
				.filter((field) => conditionsMet(field.conditions, values))
				.map((field) => {
					const Row = FIELD_ROWS[field.type];

					return (
						<Row
							key={field.name}
							field={field}
							value={values[field.name]}
							onChange={(value) => setValue(field.name, value)}
							id={`${ID_PREFIX}-${field.name}`}
						/>
					);
				})}
		</CardFrame>
	);
}
