import { useState } from '@wordpress/element';
import { Button, Notice } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { useCreateConnection } from './useMcpStatus';
import styles from './McpConnectionsPanel.module.scss';

/**
 * Connect a client: pick it, confirm, then see its config once.
 * The payload lives only in the mutation result (gcTime 0); nothing persists it.
 *
 * @param {Object}                           props
 * @param {Array<{id:string, label:string}>} props.clients Clients the site can configure.
 * @param {boolean}                          props.ready   Whether every requirement is met.
 */
export default function ConnectClient({ clients, ready }) {
	const [client, setClient] = useState(null);
	const create = useCreateConnection();

	const close = () => {
		setClient(null);
		create.reset();
	};

	const createConnection = () => {
		create.mutate(client.id);
	};

	// The payload exists only as the mutation result; reset() discards it.
	if (create.data) {
		return (
			<OneTimeResult
				payload={create.data}
				clientLabel={client.label}
				onDone={close}
			/>
		);
	}

	return (
		<section className={styles.section}>
			<h4 className={styles.heading}>
				{__('Connect a client', 'modula-best-grid-gallery')}
			</h4>
			{!ready && (
				<p className={styles.muted}>
					{__(
						'Meet the requirements above to create a connection.',
						'modula-best-grid-gallery'
					)}
				</p>
			)}
			{!client && (
				<div className={styles.clients}>
					{clients.map((option) => (
						<Button
							key={option.id}
							variant="secondary"
							disabled={!ready}
							onClick={() => setClient(option)}
						>
							{option.label}
						</Button>
					))}
				</div>
			)}
			{client && (
				<div className={styles.confirm}>
					<p>
						{sprintf(
							/* translators: %s: MCP client name, such as Claude Code */
							__(
								'Create a connection for %s? Modula adds an Application Password to the Modula agent and shows it once. The agent can use only Modula tools and cannot change site settings.',
								'modula-best-grid-gallery'
							),
							client.label
						)}
					</p>
					<div className={styles.buttons}>
						<Button
							variant="primary"
							isBusy={create.isPending}
							disabled={create.isPending}
							onClick={createConnection}
						>
							{__(
								'Create connection',
								'modula-best-grid-gallery'
							)}
						</Button>
						<Button
							variant="tertiary"
							disabled={create.isPending}
							onClick={close}
						>
							{__('Cancel', 'modula-best-grid-gallery')}
						</Button>
					</div>
					{create.isError && (
						<Notice status="error" isDismissible={false}>
							{create.error.message}
						</Notice>
					)}
				</div>
			)}
		</section>
	);
}

function OneTimeResult({ payload, clientLabel, onDone }) {
	const [copyStatus, setCopyStatus] = useState('');

	const copy = async () => {
		try {
			await window.navigator.clipboard.writeText(payload.config.content);
			setCopyStatus(__('Copied', 'modula-best-grid-gallery'));
		} catch (_error) {
			setCopyStatus(
				__(
					'Copy failed. Select the text and copy it.',
					'modula-best-grid-gallery'
				)
			);
		}
	};

	return (
		<section className={styles.section}>
			<h4 className={styles.heading}>
				{__('Your connection', 'modula-best-grid-gallery')}
			</h4>
			<Notice status="warning" isDismissible={false}>
				{__(
					'This is shown only once and contains the connection password. Copy it now; reloading or closing this screen removes it.',
					'modula-best-grid-gallery'
				)}
			</Notice>
			<p>
				{sprintf(
					/* translators: %s: MCP client name, such as Claude Code */
					__(
						'Run this command in a terminal to add Modula to %s:',
						'modula-best-grid-gallery'
					),
					clientLabel
				)}
			</p>
			<pre className={styles.config}>
				<code>{payload.config.content}</code>
			</pre>
			<p className={styles.muted}>
				{__(
					'Calls through this connection run as the Modula agent. It can use only Modula tools and cannot change site settings.',
					'modula-best-grid-gallery'
				)}
			</p>
			<div className={styles.buttons}>
				<Button variant="primary" onClick={copy}>
					{__('Copy', 'modula-best-grid-gallery')}
				</Button>
				<Button variant="tertiary" onClick={onDone}>
					{__('Done', 'modula-best-grid-gallery')}
				</Button>
				{copyStatus && <span aria-live="polite">{copyStatus}</span>}
			</div>
		</section>
	);
}
