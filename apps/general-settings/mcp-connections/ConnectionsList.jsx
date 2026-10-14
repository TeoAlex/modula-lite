import { useState } from '@wordpress/element';
import { Button, Notice, Spinner } from '@wordpress/components';
import { dateI18n, getSettings } from '@wordpress/date';
import { __, sprintf } from '@wordpress/i18n';
import { useConnections, useDisconnect, useRegenerate } from './useMcpStatus';
import OneTimeResult from './OneTimeResult';
import styles from './McpConnectionsPanel.module.scss';

/**
 * A connection as the list route describes it. Never carries a secret.
 *
 * @typedef {Object} McpConnection
 * @property {string}      id             Grant id or Application Password UUID.
 * @property {string}      kind           `oauth` or `password`; Phase 2 adds `gateway`.
 * @property {string}      label          Client name.
 * @property {string|null} approver       Approving administrator (OAuth).
 * @property {string|null} access         `read-write` or `read-only` (OAuth).
 * @property {number}      created        Unix time.
 * @property {number|null} last_used      Unix time, or null when never used.
 * @property {boolean}     can_regenerate Whether Regenerate applies.
 */

const KIND_LABELS = {
	oauth: () => __('Signed in', 'modula-best-grid-gallery'),
	password: () => __('Password', 'modula-best-grid-gallery'),
};

const ACCESS_LABELS = {
	'read-write': () => __('Read & write', 'modula-best-grid-gallery'),
	'read-only': () => __('Read only', 'modula-best-grid-gallery'),
};

function formatTime(timestamp) {
	return dateI18n(getSettings().formats.datetime, new Date(timestamp * 1000));
}

/**
 * Connections: every connection with Disconnect, and Regenerate for Password connections.
 * A regenerated payload lives only in the mutation result (gcTime 0), like a created one.
 *
 * @param {Object}  props
 * @param {boolean} props.passwordReady Whether a new password can be issued.
 */
export default function ConnectionsList({ passwordReady }) {
	const { data: connections, isPending, error } = useConnections();
	const regenerate = useRegenerate();

	// The payload exists only as the mutation result; reset() discards it.
	if (regenerate.data) {
		return (
			<OneTimeResult
				payload={regenerate.data}
				onDone={() => regenerate.reset()}
			/>
		);
	}

	return (
		<section className={styles.section}>
			<h4 className={styles.heading}>
				{__('Connections', 'modula-best-grid-gallery')}
			</h4>
			{/* Shown above the list: a failed regenerate can remove its own row. */}
			{regenerate.isError && (
				<Notice status="error" isDismissible={false}>
					{regenerate.error.message}
				</Notice>
			)}
			<ConnectionsBody
				connections={connections}
				isPending={isPending}
				error={error}
				regenerate={regenerate}
				passwordReady={passwordReady}
			/>
		</section>
	);
}

function ConnectionsBody({
	connections,
	isPending,
	error,
	regenerate,
	passwordReady,
}) {
	if (isPending) {
		return <Spinner />;
	}

	if (error) {
		return (
			<Notice status="error" isDismissible={false}>
				{error.message ||
					__(
						'Could not load the connections.',
						'modula-best-grid-gallery'
					)}
			</Notice>
		);
	}

	if (connections.length === 0) {
		return (
			<p className={styles.muted}>
				{__(
					'No AI client is connected yet.',
					'modula-best-grid-gallery'
				)}
			</p>
		);
	}

	return (
		<ul className={styles.connections}>
			{connections.map((connection) => (
				<ConnectionRow
					key={connection.id}
					connection={connection}
					regenerate={regenerate}
					passwordReady={passwordReady}
				/>
			))}
		</ul>
	);
}

/**
 * One connection, with its actions behind a confirmation.
 *
 * @param {Object}        props
 * @param {McpConnection} props.connection    Connection shown in the row.
 * @param {Object}        props.regenerate    Shared regenerate mutation.
 * @param {boolean}       props.passwordReady Whether a new password can be issued.
 */
function ConnectionRow({ connection, regenerate, passwordReady }) {
	const disconnect = useDisconnect();
	const [confirming, setConfirming] = useState(null);

	// Keyed like CONFIRMATIONS: the confirmed action runs its own mutation.
	const mutations = { disconnect, regenerate };
	const busy = disconnect.isPending || regenerate.isPending;

	return (
		<li className={styles.connection}>
			<div className={styles.connectionHeader}>
				<strong>{connection.label}</strong>
				<span className={styles.kind}>
					{KIND_LABELS[connection.kind]?.() ?? connection.kind}
				</span>
			</div>
			<ConnectionDetails connection={connection} />
			{confirming ? (
				<Confirmation
					action={confirming}
					connection={connection}
					busy={busy}
					onConfirm={() =>
						mutations[confirming].mutate(connection.id)
					}
					onCancel={() => setConfirming(null)}
				/>
			) : (
				<div className={styles.buttons}>
					<Button
						variant="secondary"
						isDestructive
						size="compact"
						disabled={busy}
						onClick={() => setConfirming('disconnect')}
					>
						{__('Disconnect', 'modula-best-grid-gallery')}
					</Button>
					{connection.can_regenerate && (
						<Button
							variant="secondary"
							size="compact"
							disabled={busy || !passwordReady}
							onClick={() => {
								regenerate.reset();
								setConfirming('regenerate');
							}}
						>
							{__('Regenerate', 'modula-best-grid-gallery')}
						</Button>
					)}
				</div>
			)}
			{disconnect.isError && (
				<Notice status="error" isDismissible={false}>
					{disconnect.error.message}
				</Notice>
			)}
		</li>
	);
}

/** @param {{connection: McpConnection}} props */
function ConnectionDetails({ connection }) {
	const details = [];
	if (connection.approver) {
		details.push(
			sprintf(
				/* translators: %s: name of the administrator who approved the connection */
				__('Approved by %s', 'modula-best-grid-gallery'),
				connection.approver
			)
		);
	}
	if (connection.access) {
		details.push(ACCESS_LABELS[connection.access]?.() ?? connection.access);
	}
	details.push(
		sprintf(
			/* translators: %s: date and time */
			__('Created %s', 'modula-best-grid-gallery'),
			formatTime(connection.created)
		),
		connection.last_used
			? sprintf(
					/* translators: %s: date and time */
					__('Last used %s', 'modula-best-grid-gallery'),
					formatTime(connection.last_used)
				)
			: __('Never used', 'modula-best-grid-gallery')
	);

	return <p className={styles.muted}>{details.join(' · ')}</p>;
}

/** What each action does, shown before it runs. */
const CONFIRMATIONS = {
	disconnect: {
		question: () =>
			/* translators: %s: AI client name */
			__(
				'Disconnect %s? It loses access at once; other connections keep working.',
				'modula-best-grid-gallery'
			),
		confirm: () => __('Disconnect', 'modula-best-grid-gallery'),
		destructive: true,
	},
	regenerate: {
		question: () =>
			/* translators: %s: AI client name */
			__(
				'Regenerate the password of %s? The current password stops working at once, and the new config is shown once.',
				'modula-best-grid-gallery'
			),
		confirm: () => __('Regenerate', 'modula-best-grid-gallery'),
		destructive: false,
	},
};

/**
 * @param {Object}                    props
 * @param {'disconnect'|'regenerate'} props.action     Action to confirm.
 * @param {McpConnection}             props.connection Connection it applies to.
 * @param {boolean}                   props.busy       Whether an action is running.
 * @param {Function}                  props.onConfirm  Runs the action.
 * @param {Function}                  props.onCancel   Closes the confirmation.
 */
function Confirmation({ action, connection, busy, onConfirm, onCancel }) {
	const texts = CONFIRMATIONS[action];

	return (
		<div className={styles.confirmation}>
			<p>{sprintf(texts.question(), connection.label)}</p>
			<div className={styles.buttons}>
				<Button
					variant="primary"
					isDestructive={texts.destructive}
					size="compact"
					isBusy={busy}
					disabled={busy}
					onClick={onConfirm}
				>
					{texts.confirm()}
				</Button>
				<Button
					variant="tertiary"
					size="compact"
					disabled={busy}
					onClick={onCancel}
				>
					{__('Cancel', 'modula-best-grid-gallery')}
				</Button>
			</div>
		</div>
	);
}
