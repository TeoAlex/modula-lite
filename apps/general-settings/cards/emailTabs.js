import { __ } from '@wordpress/i18n';
import { valueAtPath } from '../model/settingsPageModel';

/**
 * The Email tabs the card knows, by the server's submenu value, with the
 * design's card title.
 *
 * @return {Object<string, { title: string }>} Tabs by value.
 */
function knownTabs() {
	return {
		sender: { title: __('Sender', 'modula-best-grid-gallery') },
		invitation: {
			title: __('Invitation email', 'modula-best-grid-gallery'),
		},
		selection: {
			title: __(
				'Photographer notification email',
				'modula-best-grid-gallery'
			),
		},
	};
}

/**
 * The rows a tab can show, by field name: the field kind the server must
 * send, the design's label, the control, and whether the server's help
 * stays. Sender has its own fields and, as in the design, no help; each
 * template has `{tab}.subject` and `{tab}.body`, whose help states facts the
 * design leaves out (the recipient, the placeholders).
 *
 * @param {string} tab Tab value.
 * @return {Object<string, Object>} Rows by field name.
 */
function knownRows(tab) {
	if ('sender' === tab) {
		return {
			from_name: {
				type: 'text',
				label: __('From name', 'modula-best-grid-gallery'),
				kind: 'text',
			},
			from_email: {
				type: 'text',
				label: __('From email', 'modula-best-grid-gallery'),
				kind: 'email',
			},
			reply_to: {
				type: 'text',
				label: __('Reply-to', 'modula-best-grid-gallery'),
				kind: 'email',
				placeholder: __(
					'Same as From email',
					'modula-best-grid-gallery'
				),
			},
			logo_id: {
				type: 'image_select',
				label: __('Logo', 'modula-best-grid-gallery'),
				kind: 'logo',
			},
		};
	}

	return {
		[`${tab}.subject`]: {
			type: 'text',
			label: __('Subject', 'modula-best-grid-gallery'),
			kind: 'text',
			keepsHelp: true,
		},
		[`${tab}.body`]: {
			type: 'code_editor',
			label: __('Message', 'modula-best-grid-gallery'),
			kind: 'editor',
			keepsHelp: true,
		},
	};
}

/**
 * The button below each kind of tab: Send a test email on Sender, Reset to
 * default on a template. `confirmsSent` shows where the test email went.
 *
 * @return {Object<string, Object>} Actions by kind.
 */
function knownActions() {
	return {
		test: {
			label: __('Send a test email', 'modula-best-grid-gallery'),
			busyLabel: __('Sending…', 'modula-best-grid-gallery'),
			confirmsSent: true,
		},
		reset: {
			label: __('Reset to default', 'modula-best-grid-gallery'),
			busyLabel: __('Resetting…', 'modula-best-grid-gallery'),
			confirmsSent: false,
		},
	};
}

/**
 * Sender's read-only "Sending address" line. The design has none: its From
 * name and From email rows already say it.
 *
 * @param {Object} field
 * @return {boolean} Whether the card leaves it out.
 */
function isSenderPreview(field) {
	return 'paragraph' === field.type && 'from_preview' === field.name;
}

/**
 * Whether the card can show a field on its tab: a known row of the expected
 * kind, or a button whose route, when it has one, names a path.
 *
 * @param {Object} field
 * @param {Object} rows  The tab's known rows.
 * @return {boolean} Whether the field fits.
 */
function fitsTab(field, rows) {
	if ('button' === field.type) {
		return (
			undefined === field.api ||
			('string' === typeof field.api?.path && '' !== field.api.path)
		);
	}

	return (
		Object.hasOwn(rows, field.name ?? '') &&
		rows[field.name].type === field.type
	);
}

/**
 * The tab's action from its button. A button without a route (Lite's
 * placeholder) gives an action that cannot run.
 *
 * @param {string} tab    Tab value.
 * @param {Object} button The server's button field.
 * @return {Object} Action: `{ kind, label, busyLabel, confirmsSent, api, reload }`.
 */
function tabAction(tab, button) {
	const kind = 'sender' === tab ? 'test' : 'reset';

	return {
		kind,
		...knownActions()[kind],
		api: button.api
			? {
					path: button.api.path,
					method: button.api.method ?? 'POST',
					data: button.api.data ?? {},
				}
			: null,
		reload: true === button.reload,
	};
}

/**
 * One tab: its rows and its action.
 *
 * @param {Object}   option The submenu option.
 * @param {Object}   tab    Known tab.
 * @param {Object}   rows   The tab's known rows.
 * @param {Object[]} fields The tab's fields (checked by fitsTab()).
 * @return {Object} Tab.
 */
function emailTab(option, tab, rows, fields) {
	const button = fields.find((field) => 'button' === field.type);

	return {
		value: option.value,
		label: option.label,
		title: tab.title,
		rows: fields
			.filter((field) => 'button' !== field.type)
			.map((field) => {
				const { keepsHelp = false, ...row } = rows[field.name];

				return {
					name: field.name,
					...row,
					src: field.src ?? null,
					stored: field.default ?? '',
					help: keepsHelp ? (field.description ?? null) : null,
				};
			}),
		action: button ? tabAction(option.value, button) : null,
	};
}

/**
 * The Email section's tabs from the proofing email config.
 *
 * @param {{ submenu?: Object, fields?: Object[] }} config Image proofing card config.
 * @return {Object[]|null} Tabs; null when a tab or field is one the card does
 *                         not know, or a tab has more than one button (the
 *                         card then keeps the legacy form, so no setting is
 *                         hidden).
 */
export function emailTabs({ submenu, fields = [] }) {
	const tabs = knownTabs();
	const options = submenu?.options ?? [];
	if (!options.every((option) => Object.hasOwn(tabs, option.value))) {
		return null;
	}
	const shownFields = fields.filter((field) => !isSenderPreview(field));
	const byTab = options.map((option) => ({
		option,
		rows: knownRows(option.value),
		fields: shownFields.filter((field) => option.value === field.group),
	}));
	const placedCount = byTab.reduce(
		(count, entry) => count + entry.fields.length,
		0
	);
	const isKnown =
		placedCount === shownFields.length &&
		byTab.every(
			(entry) =>
				entry.fields.every((field) => fitsTab(field, entry.rows)) &&
				entry.fields.filter((field) => 'button' === field.type)
					.length <= 1
		);
	if (!isKnown) {
		return null;
	}

	return byTab.map((entry) =>
		emailTab(
			entry.option,
			tabs[entry.option.value],
			entry.rows,
			entry.fields
		)
	);
}

/**
 * Whether any row of any tab differs from its stored value. Pro's routes
 * read the stored option, so the test email and Reset wait for the Save.
 *
 * @param {Object[]} tabs   Tabs from emailTabs().
 * @param {Object}   values The option's current value.
 * @return {boolean} Whether edits are unsaved.
 */
export function hasUnsavedEdits(tabs, values) {
	return tabs.some((tab) =>
		tab.rows.some(
			(row) =>
				(valueAtPath(values, row.name) ?? row.stored) !== row.stored
		)
	);
}
