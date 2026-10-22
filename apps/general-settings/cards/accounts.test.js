/*
 * The DOM decodes entities in server copy, as in wp-admin. A plain block
 * comment: Jest reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */
import { accountRows } from './accounts';

const API = (path, action) => ({
	path,
	method: 'POST',
	data: action ? { action } : {},
});

/**
 * The social media fields as the settings class sends them
 * (`get_social_media()`), for one state of the three accounts.
 *
 * @param {Object}  state
 * @param {boolean} [state.instagram] Instagram is connected.
 * @param {boolean} [state.youtube]   YouTube is connected.
 * @param {boolean} [state.vimeo]     Vimeo is connected.
 * @param {string}  [state.clientId]  Stored Vimeo client ID.
 * @param {boolean} [state.locked]    Lite: every account locked.
 * @return {Object} Card config.
 */
function socialMedia({
	instagram = false,
	youtube = false,
	vimeo = false,
	clientId = '',
	locked = false,
} = {}) {
	return {
		fields: [
			{
				id: 'instagram',
				type: 'oauth',
				provider: 'instagram',
				label: 'Instagram',
				title: 'Instagram',
				status: {
					connected: instagram,
					textConnected: 'Connected',
					textDisconnected: 'Not connected',
				},
				connect: { href: 'https://ig.example/auth', label: 'Connect' },
				disconnect: {
					label: 'Disconnect',
					api: API('/modula-instagram/v1/token/disconnect/'),
				},
				docs: { href: 'https://kb.example/ig', label: 'Need help?' },
				locked,
				badge: locked ? 'trio' : null,
			},
			{
				id: 'youtube',
				type: 'oauth',
				provider: 'youtube',
				label: 'YouTube',
				title: 'YouTube',
				status: {
					connected: youtube,
					textConnected: 'Connected',
					textDisconnected: 'Not connected',
				},
				// The server sends '#' once connected.
				connect: {
					href: youtube ? '#' : 'https://google.example/auth',
					label: 'Connect',
				},
				refresh: {
					label: 'Refresh token',
					api: API(
						'/modula-best-grid-gallery/v1/video/youtube/',
						'refresh'
					),
				},
				disconnect: {
					label: 'Disconnect',
					api: API(
						'/modula-best-grid-gallery/v1/video/youtube/',
						'disconnect'
					),
				},
				docs: { href: 'https://kb.example/yt', label: 'Need help?' },
				locked,
				badge: locked ? 'starter' : null,
			},
			{
				id: 'vimeo_credentials',
				type: 'credentials_group',
				label: 'Vimeo',
				oauth: {
					status: {
						connected: vimeo,
						textConnected: 'Connected',
						textDisconnected: 'Not connected',
					},
					connect: {
						href: vimeo
							? '#'
							: 'https://api.vimeo.com/oauth/authorize',
						label: clientId
							? 'Connect to Vimeo'
							: 'Save your credentials first',
						disabled: '' === clientId,
					},
					disconnect: {
						label: 'Disconnect',
						api: API(
							'/modula-best-grid-gallery/v1/video/vimeo/',
							'disconnect'
						),
					},
					docs: {
						href: 'https://kb.example/vi',
						label: 'Need help?',
					},
				},
				fields: [
					{
						type: 'text',
						name: 'modula_video_vimeo_creds.client_id',
						label: 'Client ID',
						default: clientId,
						readonly: vimeo,
					},
					{
						type: 'text',
						name: 'modula_video_vimeo_creds.client_secret',
						label: 'Client secret',
						default: '',
						readonly: vimeo,
					},
					{
						type: 'text',
						name: 'vimeo_redirect_uri',
						label: 'Redirect URI',
						default: 'https://site.example/wp-admin/redirect',
						readonly: true,
					},
				],
				locked,
				badge: locked ? 'starter' : null,
			},
		],
	};
}

describe('accountRows', () => {
	it('lists Instagram, YouTube and Vimeo with the server’s names and status', () => {
		const rows = accountRows(socialMedia({ youtube: true }));

		expect(
			rows.map(({ id, label, status, connected }) => [
				id,
				label,
				status,
				connected,
			])
		).toEqual([
			['instagram', 'Instagram', 'Not connected', false],
			['youtube', 'YouTube', 'Connected', true],
			['vimeo_credentials', 'Vimeo', 'Not connected', false],
		]);
	});

	it('offers Connect while not connected, and Refresh (where the server has it) and Disconnect once connected', () => {
		const [instagram, youtube, vimeo] = accountRows(
			socialMedia({ instagram: true })
		);
		const connectedYoutube = accountRows(socialMedia({ youtube: true }))[1];

		expect(instagram.actions).toEqual([
			{
				kind: 'disconnect',
				label: 'Disconnect',
				api: API('/modula-instagram/v1/token/disconnect/'),
			},
		]);
		expect(youtube.actions).toEqual([
			{
				kind: 'connect',
				label: 'Connect',
				href: 'https://google.example/auth',
				disabled: false,
			},
		]);
		expect(connectedYoutube.actions).toEqual([
			{
				kind: 'refresh',
				label: 'Refresh',
				api: API(
					'/modula-best-grid-gallery/v1/video/youtube/',
					'refresh'
				),
			},
			{
				kind: 'disconnect',
				label: 'Disconnect',
				api: API(
					'/modula-best-grid-gallery/v1/video/youtube/',
					'disconnect'
				),
			},
		]);
		// Vimeo needs its app keys stored before it can connect.
		expect(vimeo.actions).toEqual([
			{
				kind: 'connect',
				label: 'Connect',
				href: 'https://api.vimeo.com/oauth/authorize',
				disabled: true,
			},
		]);
	});

	it('disables Connect when the server has no address for it', () => {
		const config = socialMedia();
		config.fields[0].connect.href = '#';

		expect(accountRows(config)[0].actions[0].disabled).toBe(true);
	});

	it('carries each account’s own lock, plan and help link', () => {
		const rows = accountRows(socialMedia({ locked: true }));

		expect(rows.map(({ locked, badge }) => [locked, badge])).toEqual([
			[true, 'trio'],
			[true, 'starter'],
			[true, 'starter'],
		]);
		expect(rows[2].docs).toEqual({
			href: 'https://kb.example/vi',
			label: 'Need help?',
		});
		expect(accountRows(socialMedia())[0].locked).toBe(false);
	});

	it('never shows a locked account as connected, though its token is stored', () => {
		const stored = { instagram: true, youtube: true, vimeo: true };
		const rowStates = (rows) =>
			rows.map(({ id, status, connected }) => [id, status, connected]);

		expect(
			rowStates(accountRows(socialMedia({ ...stored, locked: true })))
		).toEqual([
			['instagram', 'Not connected', false],
			['youtube', 'Not connected', false],
			['vimeo_credentials', 'Not connected', false],
		]);
		// The plan unlocks it again: the stored token connects with no reconnect.
		expect(rowStates(accountRows(socialMedia(stored)))).toEqual([
			['instagram', 'Connected', true],
			['youtube', 'Connected', true],
			['vimeo_credentials', 'Connected', true],
		]);
	});

	it('names accounts and app keys by their translated server labels, as plain text', () => {
		const config = socialMedia();
		config.fields[0].label = 'Instagram &amp; Reels';
		config.fields[2].label = 'Vimeo (Konto)';
		config.fields[2].fields[1].label = 'Client-Geheimnis';
		const rows = accountRows(config);

		expect(rows[0].label).toBe('Instagram & Reels');
		expect(rows[2].label).toBe('Vimeo (Konto)');
		expect(rows[2].keys[1].label).toBe('Client-Geheimnis');
	});

	it('gives Vimeo its app keys with the server’s labels, read-only while connected', () => {
		const keys = (state) =>
			accountRows(socialMedia(state))[2].keys.map(
				({ name, label, kind, readOnly }) => [
					name,
					label,
					kind,
					readOnly,
				]
			);

		expect(keys({})).toEqual([
			['modula_video_vimeo_creds.client_id', 'Client ID', 'text', false],
			[
				'modula_video_vimeo_creds.client_secret',
				'Client secret',
				'password',
				false,
			],
			['vimeo_redirect_uri', 'Redirect URI', 'copy', true],
		]);
		expect(keys({ vimeo: true }).map((key) => key[3])).toEqual([
			true,
			true,
			true,
		]);
		expect(accountRows(socialMedia())[0].keys).toEqual([]);
	});

	it('keeps each key’s stored value, so the card can tell unsaved keys apart', () => {
		const [clientId] = accountRows(socialMedia({ clientId: 'abc' }))[2]
			.keys;

		expect(clientId.stored).toBe('abc');
	});

	it('gives every call a method and data, as the route expects', () => {
		const config = socialMedia({ instagram: true });
		delete config.fields[0].disconnect.api.method;
		delete config.fields[0].disconnect.api.data;

		expect(accountRows(config)[0].actions[0].api).toEqual({
			path: '/modula-instagram/v1/token/disconnect/',
			method: 'POST',
			data: {},
		});
	});

	it('returns null when a field is not an account the card knows', () => {
		const unknownAccount = socialMedia();
		unknownAccount.fields.push({ id: 'flickr', type: 'oauth' });
		const unknownKey = socialMedia();
		unknownKey.fields[2].fields.push({ type: 'text', name: 'vimeo.token' });

		expect(accountRows(unknownAccount)).toBeNull();
		expect(accountRows(unknownKey)).toBeNull();
	});
});
