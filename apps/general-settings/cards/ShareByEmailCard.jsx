import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { SettingsCard, SettingsRow, TextInput, Textarea } from 'admin-ui';

/**
 * Share by email (Galleries), drawn as in the design. Mockup only: there is
 * no stored option yet, so its values stay in the card and never mark the
 * page dirty. Listed on the release gate (ticket 22) until it saves.
 */
export function ShareByEmailCard() {
	const [subject, setSubject] = useState(
		__('Check out this awesome image!', 'modula-best-grid-gallery')
	);
	const [message, setMessage] = useState('');

	return (
		<SettingsCard
			title={__('Share by email', 'modula-best-grid-gallery')}
			note={__(
				'Used when visitors share an image by email. Turn Email sharing on per gallery, in Interact › Share.',
				'modula-best-grid-gallery'
			)}
		>
			<SettingsRow
				label={__('Email subject', 'modula-best-grid-gallery')}
				controlId="modula-share-email-subject"
			>
				<TextInput
					id="modula-share-email-subject"
					value={subject}
					onChange={setSubject}
				/>
			</SettingsRow>
			<SettingsRow
				label={__('Email message', 'modula-best-grid-gallery')}
				controlId="modula-share-email-message"
				stacked
			>
				<Textarea
					id="modula-share-email-message"
					value={message}
					onChange={setMessage}
					placeholder={__(
						'Optional. The image link is added at the end.',
						'modula-best-grid-gallery'
					)}
				/>
			</SettingsRow>
		</SettingsCard>
	);
}
