import { __ } from '@wordpress/i18n';
import {
	IconNote,
	Segmented,
	SettingsRow,
	Toggle,
	rowHelpId,
	rowLabelId,
} from 'admin-ui';
import { fieldsByName } from '../model/settingsPageModel';
import { CardFrame } from '../page/CardFrame';
import { LegacyCard } from '../page/LegacyCard';
import { useCardValues } from '../page/useCardValues';
import { compressionChoices } from './compressionChoices';

// The settings class's fields in the modula_speedup option.
const TOGGLE_FIELD = 'enable_optimization';
const ID_PREFIX = 'modula-image-compression';

/**
 * The two compression types, each a segmented control.
 *
 * @return {Object[]} Field name, row label and control id.
 */
function compressionTypes() {
	return [
		{
			name: 'thumbnail_optimization',
			label: __('Thumbnails', 'modula-best-grid-gallery'),
			id: `${ID_PREFIX}-thumbnails`,
		},
		{
			name: 'lightbox_optimization',
			label: __('Lightbox', 'modula-best-grid-gallery'),
			id: `${ID_PREFIX}-lightbox`,
		},
	];
}

/**
 * Image compression (Performance): the Compression toggle and, while it is
 * on, the thumbnail and lightbox compression types. The settings class
 * disables every field when compression cannot run on this site (not a
 * production environment); the card then shows why, under its last row.
 *
 * @param {Object} props
 * @param {Object} props.card Projected settings card.
 */
export function ImageCompressionCard({ card }) {
	const { values, setValue } = useCardValues(card);
	const fields = fieldsByName(card.config);
	const toggleField = fields[TOGGLE_FIELD];

	if (!toggleField) {
		return <LegacyCard card={card} />;
	}

	const isAvailable = true !== toggleField.disabled;
	const isOn = values[TOGGLE_FIELD] === toggleField.trueValue;
	const toggleId = `${ID_PREFIX}-enabled`;
	const types = isOn
		? compressionTypes().filter((type) => fields[type.name])
		: [];
	// The note sits inside the card under the last row, as in the design
	// (not under the card like CardFrame's note), and describes every control.
	const lastRowId = 0 < types.length ? types[types.length - 1].id : toggleId;
	const note = isAvailable ? null : (
		<IconNote>
			{__('Not available on a local site.', 'modula-best-grid-gallery')}
		</IconNote>
	);
	const noteId = note ? rowHelpId(lastRowId) : undefined;

	return (
		<CardFrame
			card={card}
			title={__('Image compression', 'modula-best-grid-gallery')}
		>
			<SettingsRow
				label={__('Compression', 'modula-best-grid-gallery')}
				controlId={toggleId}
				help={lastRowId === toggleId ? note : null}
			>
				<Toggle
					id={toggleId}
					checked={isOn}
					disabled={!isAvailable}
					onChange={(checked) =>
						setValue(
							TOGGLE_FIELD,
							checked
								? toggleField.trueValue
								: toggleField.falseValue
						)
					}
					aria-describedby={noteId}
				/>
			</SettingsRow>
			{types.map((type) => (
				<SettingsRow
					key={type.name}
					label={type.label}
					controlId={type.id}
					labelElement="span"
					help={lastRowId === type.id ? note : null}
				>
					<Segmented
						options={compressionChoices(fields[type.name].options)}
						value={values[type.name] ?? ''}
						disabled={!isAvailable}
						onChange={(value) => setValue(type.name, value)}
						aria-labelledby={rowLabelId(type.id)}
						aria-describedby={noteId}
					/>
				</SettingsRow>
			))}
		</CardFrame>
	);
}
