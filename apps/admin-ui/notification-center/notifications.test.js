/*
 * The DOM decodes entities in server copy, as in wp-admin. A plain block
 * comment: Jest reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */
import { notificationItems, withoutNotification } from './notifications';

/**
 * One notification as `WPChill_Notifications::get_notifications()` sends it.
 *
 * @param {Object} overrides
 * @return {Object} Notification.
 */
function notice(overrides = {}) {
	return {
		id: 'modula-import',
		title: 'Import process completed.',
		message: '<p>3 galleries were imported.</p>',
		dismissible: true,
		actions: [],
		timed: false,
		source: { slug: 'modula', name: 'Modula', icon: 'https://x/m.svg' },
		time_ago: '2 days ago',
		...overrides,
	};
}

describe('notificationItems', () => {
	it('lists every status group in the order the server sends them', () => {
		const items = notificationItems({
			error: [notice({ id: 'a' })],
			warning: [notice({ id: 'b' }), notice({ id: 'c' })],
			success: [],
			info: [notice({ id: 'd' })],
		});

		expect(items.map((item) => item.id)).toEqual(['a', 'b', 'c', 'd']);
	});

	it('is empty when the server has none (it sends an empty list)', () => {
		expect(notificationItems([])).toEqual([]);
		expect(notificationItems(undefined)).toEqual([]);
	});

	it('keeps the HTML title and message, and names the source and age', () => {
		expect(notificationItems({ info: [notice()] })).toEqual([
			{
				id: 'modula-import',
				title: 'Import process completed.',
				message: '<p>3 galleries were imported.</p>',
				source: 'Modula',
				when: '2 days ago',
				dismissible: true,
				timed: 0,
				actions: [],
			},
		]);
	});

	it('reads the title as plain text, since it names a button', () => {
		const [item] = notificationItems({
			info: [notice({ title: '<strong>Import</strong> done &amp; ok' })],
		});

		expect(item.title).toBe('Import done & ok');
	});

	it('can be dismissed unless the server says otherwise', () => {
		const [kept, missing] = notificationItems({
			warning: [
				notice({ id: 'kept', dismissible: false }),
				notice({ id: 'missing', dismissible: undefined }),
			],
		});

		expect(kept.dismissible).toBe(false);
		expect(missing.dismissible).toBe(true);
	});

	it('keeps a timed notification’s delay, and none for anything else', () => {
		const [timed, untimed, broken] = notificationItems({
			success: [
				notice({ id: 't', timed: 5000 }),
				notice({ id: 'u', timed: false }),
				notice({ id: 'b', timed: '5000' }),
			],
		});

		expect([timed.timed, untimed.timed, broken.timed]).toEqual([
			5000, 0, 0,
		]);
	});

	it('reads each action as plain text, with its link, callback and dismissal', () => {
		const [item] = notificationItems({
			warning: [
				notice({
					actions: [
						{
							label: 'Fix &amp; reload',
							callback: 'modulaCustomUrlHybridFixLinks',
							variant: 'primary',
						},
						{
							label: 'Read more',
							url: 'https://x.test/?a=1&#038;b=2',
							target: '_blank',
						},
						{ label: 'Dismiss', dismiss: true, permanent: true },
					],
				}),
			],
		});

		expect(item.actions).toEqual([
			{
				label: 'Fix & reload',
				url: '',
				target: '',
				callback: 'modulaCustomUrlHybridFixLinks',
				dismiss: false,
				permanent: false,
				variant: 'primary',
			},
			{
				label: 'Read more',
				url: 'https://x.test/?a=1&b=2',
				target: '_blank',
				callback: '',
				dismiss: false,
				permanent: false,
				variant: 'secondary',
			},
			{
				label: 'Dismiss',
				url: '',
				target: '',
				callback: '',
				dismiss: true,
				permanent: true,
				variant: 'secondary',
			},
		]);
	});

	it('leaves out entries that are not notifications', () => {
		const items = notificationItems({
			info: [null, 'text', notice({ id: '' }), notice({ id: 'ok' })],
			other: 'not a list',
		});

		expect(items.map((item) => item.id)).toEqual(['ok']);
	});
});

describe('withoutNotification', () => {
	it('drops one notification and keeps the rest in their groups', () => {
		const response = {
			warning: [notice({ id: 'a' }), notice({ id: 'b' })],
			info: [notice({ id: 'c' })],
		};

		expect(
			notificationItems(withoutNotification(response, 'a')).map(
				(item) => item.id
			)
		).toEqual(['b', 'c']);
		// The cached response itself is left as it was.
		expect(response.warning).toHaveLength(2);
	});

	it('leaves an empty or missing response as it is', () => {
		expect(withoutNotification([], 'a')).toEqual([]);
		expect(withoutNotification(undefined, 'a')).toBeUndefined();
	});
});
