import { useMutation } from '@tanstack/react-query';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	Button,
	ImagePicker,
	SettingsRow,
	Tabs,
	TextInput,
	rowLabelId,
} from 'admin-ui';
import CodeEditorField from '../fields/CodeEditorField';
import { saveErrorMessage, valueAtPath } from '../model/settingsPageModel';
import { CardFrame } from '../page/CardFrame';
import { CardNotice } from '../page/CardNotice';
import { LegacyCard } from '../page/LegacyCard';
import {
	attachmentIdOf,
	hasMediaLibrary,
	useImageLibrary,
	useImagePreview,
} from '../page/mediaLibrary';
import { useCardValues } from '../page/useCardValues';
import { useApiCall } from '../query/useApiCall';
import { emailTabs, hasUnsavedEdits } from './emailTabs';

const ID_PREFIX = 'modula-email';

/**
 * @param {string} name Field name.
 * @return {string} Control id.
 */
function controlIdOf(name) {
	return `${ID_PREFIX}-${name.replace(/\./g, '-')}`;
}

/**
 * Email (the Email section): Sender, Invitation and Photographer
 * notification tabs over Pro's proofing email option. Fields save through
 * the global Save; "Send a test email" and "Reset to default" call Pro's
 * routes at once, once the edits are saved. In Lite (no Pro tab) Lite's
 * placeholder shows Sender locked, with the tabs and the test email
 * disabled.
 *
 * @param {Object} props
 * @param {Object} props.card Projected settings card.
 */
export function EmailCard({ card }) {
	const { values, setValue } = useCardValues(card);
	const [selectedTab, setSelectedTab] = useState(null);
	const tabs = emailTabs(card.config);

	if (null === tabs || 0 === tabs.length) {
		return <LegacyCard card={card} />;
	}

	const tab = tabs.find(({ value }) => value === selectedTab) ?? tabs[0];
	// A locked section disables everything in it natively, tabs included.
	const Section = card.locked ? 'fieldset' : 'div';

	return (
		<Section className="modula-settings-email" disabled={card.locked}>
			<Tabs
				label={__('Email', 'modula-best-grid-gallery')}
				tabs={tabs}
				value={tab.value}
				onChange={setSelectedTab}
			>
				<CardFrame card={card} title={tab.title}>
					{tab.rows.map((row) => {
						const rowProps = {
							row,
							value: valueAtPath(values, row.name),
							onChange: (next) => setValue(row.name, next),
						};

						return 'logo' === row.kind ? (
							<LogoRow key={row.name} {...rowProps} />
						) : (
							<EmailRow key={row.name} {...rowProps} />
						);
					})}
				</CardFrame>
				{tab.action ? (
					<TabAction
						key={tab.value}
						action={tab.action}
						waitsForSave={hasUnsavedEdits(tabs, values)}
					/>
				) : null}
			</Tabs>
		</Section>
	);
}

/**
 * The logo: a thumbnail with Choose image / Replace and Remove, through
 * the media library.
 *
 * @param {Object}   props
 * @param {Object}   props.row      Logo row (`stored`, `src`).
 * @param {*}        props.value    Chosen attachment ID.
 * @param {Function} props.onChange
 */
function LogoRow({ row, value, onChange }) {
	const id = controlIdOf(row.name);
	const preview = useImagePreview(attachmentIdOf(value), {
		default: row.stored,
		src: row.src,
	});
	const openLibrary = useImageLibrary({
		title: __('Choose a logo', 'modula-best-grid-gallery'),
		buttonText: __('Use this image', 'modula-best-grid-gallery'),
		onSelect: ({ id: chosenId, src }) => {
			preview.remember(chosenId, src);
			onChange(chosenId);
		},
	});

	return (
		<SettingsRow label={row.label} controlId={id} labelElement="span">
			<ImagePicker
				src={preview.src}
				alt={row.label}
				chooseLabel={__('Choose image', 'modula-best-grid-gallery')}
				replaceLabel={__('Replace', 'modula-best-grid-gallery')}
				removeLabel={__('Remove', 'modula-best-grid-gallery')}
				disabled={!hasMediaLibrary()}
				onChoose={openLibrary}
				// The option stores no logo as 0, as Pro's number sanitizer does.
				onRemove={() => onChange(0)}
				aria-labelledby={rowLabelId(id)}
			/>
		</SettingsRow>
	);
}

/**
 * A text or email row, or the message editor (the existing HTML editor,
 * inside the new card).
 *
 * @param {Object}   props
 * @param {Object}   props.row      `{ name, label, kind, placeholder, help }`.
 * @param {*}        props.value
 * @param {Function} props.onChange
 */
function EmailRow({ row, value, onChange }) {
	const id = controlIdOf(row.name);

	if ('editor' === row.kind) {
		return (
			<div className="modula-admin-row is-stacked modula-settings-email__editor">
				<CodeEditorField
					field={{
						name: row.name,
						label: row.label,
						description: row.help,
						mode: 'htmlmixed',
						wysiwyg: true,
						defaultView: 'visual',
					}}
					fieldState={{ state: { value: value ?? '' } }}
					handleChange={onChange}
				/>
			</div>
		);
	}

	return (
		<SettingsRow label={row.label} controlId={id} help={row.help}>
			<TextInput
				id={id}
				type={'email' === row.kind ? 'email' : 'text'}
				value={value ?? ''}
				onChange={onChange}
				placeholder={row.placeholder}
			/>
		</SettingsRow>
	);
}

/**
 * The tab's button below its card. "Send a test email" mails the current
 * user with the saved sender; "Reset to default" restores the stored
 * template, then reloads the page as Pro asks. Both read the stored option,
 * so they wait while edits are unsaved (a reload would also drop them).
 *
 * @param {Object}  props
 * @param {Object}  props.action       From emailTabs().
 * @param {boolean} props.waitsForSave Edits are unsaved.
 */
function TabAction({ action, waitsForSave }) {
	const doApiCall = useApiCall();
	const call = useMutation({
		mutationFn: () =>
			doApiCall(action.api.path, action.api.method, action.api.data),
		onSuccess: () => {
			if (action.reload) {
				window.location.reload();
			}
		},
	});
	const status =
		call.isSuccess && action.confirmsSent ? sentMessage(call.data) : null;

	return (
		<div className="modula-settings-email__action">
			<Button
				disabled={null === action.api || waitsForSave || call.isPending}
				onClick={() => call.mutate()}
			>
				{call.isPending ? action.busyLabel : action.label}
			</Button>
			<p className="modula-settings-email__status" role="status">
				{waitsForSave
					? __('Save your changes first.', 'modula-best-grid-gallery')
					: status}
			</p>
			{call.isError ? (
				<CardNotice tone="error" role="alert">
					{saveErrorMessage(
						call.error,
						__('The request failed.', 'modula-best-grid-gallery')
					)}
				</CardNotice>
			) : null}
		</div>
	);
}

/**
 * @param {Object} response The test email route's response (`to`).
 * @return {string} Confirmation, naming the address when the route does.
 */
function sentMessage(response) {
	if ('string' === typeof response?.to && '' !== response.to) {
		return sprintf(
			/* translators: %s: email address. */
			__('Test email sent to %s.', 'modula-best-grid-gallery'),
			response.to
		);
	}

	return __('Test email sent.', 'modula-best-grid-gallery');
}
