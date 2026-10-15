import { useState } from '@wordpress/element';
import { Button, Notice, Spinner } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { useActivity, useClearActivity } from './useMcpStatus';
import { formatTime, kindLabel } from './connectionLabels';
import styles from './McpConnectionsPanel.module.scss';

/**
 * A row of the activity route. Never carries arguments, content or secrets.
 *
 * @typedef {Object} McpActivity
 * @property {string}  id    Stable row id.
 * @property {number}  time  Unix time.
 * @property {string}  event `call`, `connect`, `disconnect`, `regenerate`, `turned-on` or `turned-off`.
 * @property {string}  tool  Tool or ability name for a call; empty otherwise.
 * @property {string}  label Client name, or the administrator for a site-wide event.
 * @property {string}  kind  `oauth`, `password` or `administrator`.
 * @property {boolean} ok    Whether it succeeded.
 * @property {string}  [reason] Reason code of a failed call; empty or missing when unknown.
 */

const EVENT_LABELS = {
	connect: () => __('Connected', 'modula-best-grid-gallery'),
	disconnect: () => __('Disconnected', 'modula-best-grid-gallery'),
	regenerate: () => __('Password regenerated', 'modula-best-grid-gallery'),
	'turned-on': () => __('Connections turned on', 'modula-best-grid-gallery'),
	'turned-off': () =>
		__('Connections turned off', 'modula-best-grid-gallery'),
};

/** Activity: recent tool calls through connections and connection events, with Clear activity. */
export default function ActivityLog() {
	const { data: rows, isPending, error } = useActivity();

	return (
		<section className={styles.section}>
			<h4 className={styles.heading}>
				{__('Activity', 'modula-best-grid-gallery')}
			</h4>
			<ActivityBody rows={rows} isPending={isPending} error={error} />
		</section>
	);
}

function ActivityBody({ rows, isPending, error }) {
	if (isPending) {
		return <Spinner />;
	}

	if (error) {
		return (
			<Notice status="error" isDismissible={false}>
				{error.message ||
					__(
						'Could not load the activity.',
						'modula-best-grid-gallery'
					)}
			</Notice>
		);
	}

	if (rows.length === 0) {
		return (
			<p className={styles.muted}>
				{__(
					'No activity yet. Tool calls made through connections appear here.',
					'modula-best-grid-gallery'
				)}
			</p>
		);
	}

	return (
		<>
			<div className={styles.activityScroll}>
				<table className={styles.activity}>
					<thead>
						<tr>
							<th>{__('Tool', 'modula-best-grid-gallery')}</th>
							<th>
								{__('Connection', 'modula-best-grid-gallery')}
							</th>
							<th>{__('When', 'modula-best-grid-gallery')}</th>
							<th>{__('Result', 'modula-best-grid-gallery')}</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((row) => (
							<ActivityRow key={row.id} row={row} />
						))}
					</tbody>
				</table>
			</div>
			<ClearActivity />
		</>
	);
}

/** @param {{row: McpActivity}} props */
function ActivityRow({ row }) {
	return (
		<tr>
			<td>
				{row.event === 'call' ? (
					<code>{row.tool}</code>
				) : (
					(EVENT_LABELS[row.event]?.() ?? row.event)
				)}
			</td>
			<td>
				{row.label}{' '}
				<span className={styles.kind}>{kindLabel(row.kind)}</span>
			</td>
			<td>{formatTime(row.time)}</td>
			<ActivityResult row={row} />
		</tr>
	);
}

/**
 * Succeeded, or Failed with its reason code, so a refusal reads differently from an error.
 *
 * @param {{row: McpActivity}} props
 */
function ActivityResult({ row }) {
	if (row.ok) {
		return <td>{__('Succeeded', 'modula-best-grid-gallery')}</td>;
	}

	return (
		<td className={styles.failed}>
			{__('Failed', 'modula-best-grid-gallery')}
			{row.reason && (
				<>
					{' '}
					<code>{row.reason}</code>
				</>
			)}
		</td>
	);
}

/** Clear activity, behind a confirmation. */
function ClearActivity() {
	const clear = useClearActivity();
	const [confirming, setConfirming] = useState(false);

	if (!confirming) {
		return (
			<div className={styles.buttons}>
				<Button
					variant="secondary"
					size="compact"
					onClick={() => {
						clear.reset();
						setConfirming(true);
					}}
				>
					{__('Clear activity', 'modula-best-grid-gallery')}
				</Button>
			</div>
		);
	}

	return (
		<div className={styles.confirmation}>
			<p>
				{__(
					'Clear the activity log? This cannot be undone; connections keep working.',
					'modula-best-grid-gallery'
				)}
			</p>
			<div className={styles.buttons}>
				<Button
					variant="primary"
					isDestructive
					size="compact"
					isBusy={clear.isPending}
					disabled={clear.isPending}
					onClick={() =>
						clear.mutate(undefined, {
							onSuccess: () => setConfirming(false),
						})
					}
				>
					{__('Clear activity', 'modula-best-grid-gallery')}
				</Button>
				<Button
					variant="tertiary"
					size="compact"
					disabled={clear.isPending}
					onClick={() => setConfirming(false)}
				>
					{__('Cancel', 'modula-best-grid-gallery')}
				</Button>
			</div>
			{clear.isError && (
				<Notice status="error" isDismissible={false}>
					{clear.error.message}
				</Notice>
			)}
		</div>
	);
}
