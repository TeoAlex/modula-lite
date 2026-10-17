/*
 * The DOM decodes entities in server copy, as in wp-admin. A plain block
 * comment: Jest reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */
import { emailTabs, hasUnsavedEdits } from './emailTabs';

const TEST_API = {
	path: '/modula-image-proofing/v1/send-test-email',
	method: 'POST',
	data: {},
};

/**
 * A deep copy of a config (plain JSON). jsdom, which decodes the labels,
 * has no structuredClone.
 *
 * @param {Object} config
 * @return {Object} Copy.
 */
function cloneConfig(config) {
	return JSON.parse(JSON.stringify(config));
}

/**
 * One template's fields as Pro sends them (`Email_Settings::get_subtab()`).
 *
 * @param {string} tab `invitation` or `selection`.
 * @return {Object[]} Subject, body and Reset fields.
 */
function templateFields(tab) {
	return [
		{
			type: 'text',
			name: `${tab}.subject`,
			label: 'Subject (server)',
			default: `${tab} subject`,
			group: tab,
		},
		{
			type: 'code_editor',
			name: `${tab}.body`,
			label: 'Body (HTML)',
			default: `<p>${tab}</p>`,
			description: 'Available placeholders: <code>{{logo}}</code>',
			group: tab,
		},
		{
			type: 'button',
			text: 'Reset to default',
			reload: true,
			group: tab,
			api: {
				path: '/modula-image-proofing/v1/reset-email-template',
				method: 'POST',
				data: { type: tab },
			},
		},
	];
}

const PRO_CONFIG = {
	option: 'modula_image_proofing_emails',
	submenu: {
		options: [
			{ label: 'Sender', value: 'sender' },
			{ label: 'Invitation', value: 'invitation' },
			{ label: 'Photographer notification', value: 'selection' },
		],
	},
	fields: [
		{
			type: 'paragraph',
			name: 'from_preview',
			label: 'Sending address',
			group: 'sender',
		},
		{
			type: 'text',
			name: 'from_name',
			label: 'From name',
			group: 'sender',
		},
		{
			type: 'text',
			name: 'from_email',
			label: 'From email',
			group: 'sender',
		},
		{ type: 'text', name: 'reply_to', label: 'Reply-to', group: 'sender' },
		{
			type: 'image_select',
			name: 'logo_id',
			label: 'Logo',
			src: 'https://site.example/logo.png',
			group: 'sender',
		},
		{
			type: 'button',
			text: 'Send test email',
			group: 'sender',
			api: TEST_API,
		},
		...templateFields('invitation'),
		...templateFields('selection'),
	],
};

describe('emailTabs', () => {
	it('builds the Sender, Invitation and Photographer notification tabs, in the server’s order, with the design’s card titles', () => {
		expect(
			emailTabs(PRO_CONFIG).map(({ value, label, title }) => [
				value,
				label,
				title,
			])
		).toEqual([
			['sender', 'Sender', 'Sender'],
			['invitation', 'Invitation', 'Invitation email'],
			[
				'selection',
				'Photographer notification',
				'Photographer notification email',
			],
		]);
	});

	it('names Sender rows by their translated server labels, and keeps the templates’ short labels', () => {
		const config = cloneConfig(PRO_CONFIG);
		config.fields.find((field) => 'from_name' === field.name).label =
			'Nom d&#039;expéditeur';
		const [sender, invitation] = emailTabs(config);

		expect(sender.rows[0].label).toBe("Nom d'expéditeur");
		// Each template tab already names its email, so "Subject" and
		// "Message" stay short (the server's labels say which email).
		expect(invitation.rows.map((row) => row.label)).toEqual([
			'Subject',
			'Message',
		]);
	});

	it('gives Sender the server’s rows and the test email, without the server’s address preview', () => {
		const [sender] = emailTabs(PRO_CONFIG);

		expect(
			sender.rows.map(({ name, label, kind, placeholder }) => [
				name,
				label,
				kind,
				placeholder,
			])
		).toEqual([
			['from_name', 'From name', 'text', undefined],
			['from_email', 'From email', 'email', undefined],
			['reply_to', 'Reply-to', 'email', 'Same as From email'],
			['logo_id', 'Logo', 'logo', undefined],
		]);
		expect(sender.rows[3].src).toBe('https://site.example/logo.png');
		// The design has no help on Sender rows.
		expect(sender.rows.map((row) => row.help)).toEqual([
			null,
			null,
			null,
			null,
		]);
		expect(sender.action).toEqual({
			kind: 'test',
			label: 'Send a test email',
			busyLabel: 'Sending…',
			api: TEST_API,
		});
	});

	it('keeps each row’s stored value, so the card can tell unsaved edits apart', () => {
		const config = cloneConfig(PRO_CONFIG);
		// fields[1] is from_name (fields[0] is the address preview).
		config.fields[1].default = 'Studio';

		expect(emailTabs(config)[0].rows[0].stored).toBe('Studio');
		expect(emailTabs(PRO_CONFIG)[1].rows[0].stored).toBe(
			'invitation subject'
		);
	});

	it('gives each template its subject, its body editor with the placeholders from its help, and Reset to default', () => {
		const config = cloneConfig(PRO_CONFIG);
		const [subject, body] = config.fields.filter(
			(field) => 'invitation' === field.group
		);
		subject.resetValue = 'Image Proofing Invitation';
		body.resetValue = '<p>{{intro_text}}</p>';
		const invitation = emailTabs(config)[1];

		expect(
			invitation.rows.map(({ name, label, kind }) => [name, label, kind])
		).toEqual([
			['invitation.subject', 'Subject', 'text'],
			['invitation.body', 'Message', 'editor'],
		]);
		expect(invitation.rows[1].help).toBeNull();
		expect(invitation.rows[1].placeholders).toEqual(['{{logo}}']);
		expect(invitation.action).toEqual({
			kind: 'reset',
			label: 'Reset to default',
			values: {
				'invitation.subject': 'Image Proofing Invitation',
				'invitation.body': '<p>{{intro_text}}</p>',
			},
		});
		// Without the defaults, Reset cannot run.
		expect(emailTabs(PRO_CONFIG)[1].action.values).toBeNull();
	});

	it('returns null for a tab, field or field kind the card does not know', () => {
		const withTab = cloneConfig(PRO_CONFIG);
		withTab.submenu.options.push({ label: 'Reminder', value: 'reminder' });
		const withField = cloneConfig(PRO_CONFIG);
		withField.fields.push({
			type: 'toggle',
			name: 'track_opens',
			group: 'sender',
		});
		const wrongKind = cloneConfig(PRO_CONFIG);
		wrongKind.fields[1].type = 'textarea';
		const badRoute = cloneConfig(PRO_CONFIG);
		badRoute.fields[5].api = { method: 'POST' };
		const twoButtons = cloneConfig(PRO_CONFIG);
		twoButtons.fields.push({ ...PRO_CONFIG.fields[5], text: 'Preview' });

		for (const config of [
			withTab,
			withField,
			wrongKind,
			badRoute,
			twoButtons,
		]) {
			expect(emailTabs(config)).toBeNull();
		}
	});

	it('offers a button without a route as an action that cannot run (Lite’s placeholder)', () => {
		const placeholder = cloneConfig(PRO_CONFIG);
		delete placeholder.fields[5].api;

		expect(emailTabs(placeholder)[0].action.api).toBeNull();
	});
});

describe('hasUnsavedEdits', () => {
	it('is true once any row of any tab differs from its stored value', () => {
		const tabs = emailTabs(PRO_CONFIG);
		const stored = {
			invitation: { subject: 'invitation subject' },
			selection: { subject: 'selection subject' },
		};

		expect(hasUnsavedEdits(tabs, stored)).toBe(false);
		expect(
			hasUnsavedEdits(tabs, {
				...stored,
				selection: { subject: 'Changed' },
			})
		).toBe(true);
	});
});
