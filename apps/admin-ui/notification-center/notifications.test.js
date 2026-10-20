/*
 * The DOM decodes entities in server copy, as in wp-admin. A plain block
 * comment: Jest reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */
import {
	notificationItems,
	runNotificationAction,
	withoutNotification,
} from './notifications';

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
		const fix = {
			label: 'Fix &amp; reload',
			callback: 'modulaCustomUrlHybridFixLinks',
			variant: 'primary',
		};
		const readMore = {
			label: 'Read more',
			url: 'https://x.test/?a=1&#038;b=2',
			target: '_blank',
		};
		const dismissal = { label: 'Dismiss', dismiss: true, permanent: true };
		const [item] = notificationItems({
			warning: [notice({ actions: [fix, readMore, dismissal] })],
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
				producerAction: fix,
			},
			{
				label: 'Read more',
				url: 'https://x.test/?a=1&b=2',
				target: '_blank',
				callback: '',
				dismiss: false,
				permanent: false,
				variant: 'secondary',
				producerAction: readMore,
			},
			{
				label: 'Dismiss',
				url: '',
				target: '',
				callback: '',
				dismiss: true,
				permanent: true,
				variant: 'secondary',
				producerAction: dismissal,
			},
		]);
	});

	it('keeps the action exactly as the producer sent it, for its callback', () => {
		// The review library's "Don't show again": its callback reads `id`.
		const noRate = {
			label: 'I already did',
			id: 'epsilon-no-rate',
			class: 'epsilon-review-button',
			dismiss: true,
			callback: 'handleButtonClick',
		};
		const [item] = notificationItems({
			info: [notice({ id: 'five-star-rate', actions: [noRate] })],
		});

		expect(item.actions[0].producerAction).toBe(noRate);
		// Reading it leaves every field as the producer sent it.
		expect(noRate).toEqual({
			label: 'I already did',
			id: 'epsilon-no-rate',
			class: 'epsilon-review-button',
			dismiss: true,
			callback: 'handleButtonClick',
		});
	});

	it('leaves out entries that are not notifications', () => {
		const items = notificationItems({
			info: [null, 'text', notice({ id: '' }), notice({ id: 'ok' })],
			other: 'not a list',
		});

		expect(items.map((item) => item.id)).toEqual(['ok']);
	});
});

describe('runNotificationAction', () => {
	afterEach(() => {
		delete window.modulaTestCallback;
	});

	/**
	 * The bell's view of a notification's only action.
	 *
	 * @param {string} id     Notification id.
	 * @param {Object} action WPChill action.
	 * @return {Object} Action from notificationItems().
	 */
	function bellAction(id, action) {
		const [item] = notificationItems({
			info: [notice({ id, actions: [action] })],
		});

		return item.actions[0];
	}

	it('gives the callback the producer’s action and the notification id', () => {
		const migrate = {
			label: 'Install &amp; go to Migrate',
			callback: 'modulaTestCallback',
			data: {
				slug: 'envira-gallery-lite',
				migrate_url: 'https://x.test/wp-admin/edit.php?a=1&b=2',
			},
		};
		window.modulaTestCallback = jest.fn();

		runNotificationAction(
			bellAction('modula-migrator-galleries-found', migrate),
			'modula-migrator-galleries-found',
			jest.fn()
		);

		// The migrator's install callback reads `data.slug` and `data.migrate_url`.
		expect(window.modulaTestCallback).toHaveBeenCalledWith(
			migrate,
			'modula-migrator-galleries-found'
		);
		expect(window.modulaTestCallback.mock.calls[0][0]).toBe(migrate);
	});

	it('calls the callback, then dismisses as the action says', () => {
		const calls = [];
		window.modulaTestCallback = (action) => calls.push(action.id);
		const onDismiss = jest.fn(() => calls.push('dismiss'));

		runNotificationAction(
			bellAction('five-star-rate', {
				label: 'Remind me later',
				id: 'epsilon-later',
				dismiss: true,
				callback: 'modulaTestCallback',
			}),
			'five-star-rate',
			onDismiss
		);

		expect(calls).toEqual(['epsilon-later', 'dismiss']);
		expect(onDismiss).toHaveBeenCalledWith('five-star-rate', false);
	});

	it('skips a callback that is missing or not a function, and still dismisses', () => {
		window.modulaTestCallback = 'not a function';
		const onDismiss = jest.fn();

		runNotificationAction(
			bellAction('a', {
				label: 'Go',
				callback: 'modulaTestCallback',
				dismiss: true,
				permanent: true,
			}),
			'a',
			onDismiss
		);
		runNotificationAction(
			bellAction('b', {
				label: 'Go',
				callback: 'modulaMissingCallback',
				dismiss: true,
			}),
			'b',
			onDismiss
		);

		expect(onDismiss.mock.calls).toEqual([
			['a', true],
			['b', false],
		]);
	});

	it('leaves the notification when the action does not dismiss', () => {
		const onDismiss = jest.fn();

		runNotificationAction(
			bellAction('a', { label: 'Read more', url: 'https://x.test' }),
			'a',
			onDismiss
		);

		expect(onDismiss).not.toHaveBeenCalled();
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
