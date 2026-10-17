import { __, sprintf } from '@wordpress/i18n';
import { Markup } from 'interweave';
import { Button, NotificationCenter } from 'admin-ui';
import { useNotifications } from '../query/useNotifications';

/**
 * The bear avatar the settings class sends (the WPChill logo), or null when
 * it sent none; the bell then stays out of the header.
 *
 * @return {string|null} Image address.
 */
function bellIcon() {
	const icon = window.modulaSettingsNotifications?.iconUrl;

	return 'string' === typeof icon && '' !== icon ? icon : null;
}

/**
 * "Modula · 2 days ago": the source and age line under a title.
 *
 * @param {Object} item Notification from notificationItems().
 * @return {string} Meta line.
 */
function metaLine(item) {
	if ('' === item.source || '' === item.when) {
		return item.source || item.when;
	}

	return sprintf(
		/* translators: 1: plugin that sent the notification, 2: age, e.g. "2 days ago". */
		__('%1$s · %2$s', 'modula-best-grid-gallery'),
		item.source,
		item.when
	);
}

/**
 * A notification's action buttons. An action may open a link, call the
 * global function its producer enqueued (Custom URL "Fix links"), and
 * dismiss the notification, as in the WPChill notification bubble.
 *
 * @param {Object}   props
 * @param {Object}   props.item      Notification from notificationItems().
 * @param {Function} props.onDismiss Receives (id, permanent).
 */
function NotificationActions({ item, onDismiss }) {
	const run = (action) => {
		const callback = window[action.callback];
		if ('function' === typeof callback) {
			callback(action, item.id);
		}
		if (action.dismiss) {
			onDismiss(item.id, action.permanent);
		}
	};

	return item.actions.map((action, index) => (
		<Button
			key={index}
			variant={action.variant}
			href={action.url || undefined}
			target={action.target || undefined}
			onClick={() => run(action)}
		>
			{action.label}
		</Button>
	));
}

/**
 * The header bell on Modula Settings: the WPChill notification center, which
 * the floating WPChill bubble shows on other Modula screens. Without the
 * avatar from the settings class there is no bell, and nothing is fetched.
 */
export function NotificationsBell() {
	const iconSrc = bellIcon();

	return null === iconSrc ? null : <Bell iconSrc={iconSrc} />;
}

/**
 * The bell with its notifications.
 *
 * @param {Object} props
 * @param {string} props.iconSrc Avatar image.
 */
function Bell({ iconSrc }) {
	const { items, isPending, problem, dismiss, dismissAll, dismissLater } =
		useNotifications();

	// No count until the list is in: an empty bell would claim there is none.
	if (isPending) {
		return null;
	}

	const notifications = items.map((item) => ({
		id: item.id,
		title: item.title,
		meta: metaLine(item),
		// Producer HTML; Markup drops tags and attributes outside its allow list.
		body: '' !== item.message ? <Markup content={item.message} /> : null,
		actions:
			0 < item.actions.length ? (
				<NotificationActions item={item} onDismiss={dismiss} />
			) : null,
		dismissible: item.dismissible,
	}));
	const openItem = (id) => {
		const item = items.find((candidate) => candidate.id === id);
		if (item && 0 < item.timed) {
			dismissLater(id, item.timed);
		}
	};

	return (
		<NotificationCenter
			iconSrc={iconSrc}
			notifications={notifications}
			onDismiss={dismiss}
			onDismissAll={dismissAll}
			onOpenItem={openItem}
			notice={problem}
		/>
	);
}
