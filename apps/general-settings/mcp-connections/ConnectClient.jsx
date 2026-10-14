import { useState } from '@wordpress/element';
import { Button, Notice, TabPanel } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { useCreateConnection } from './useMcpStatus';
import styles from './McpConnectionsPanel.module.scss';

/**
 * A client as the status route describes it.
 *
 * @typedef {Object} McpClient
 * @property {string}                             id           Canonical client id.
 * @property {string}                             label        Client name.
 * @property {Array<{text:string, code?:string}>} steps        OAuth steps for this site.
 * @property {boolean}                            cloud        Connects from the provider's servers; needs a public HTTPS site.
 * @property {boolean}                            has_fallback Whether a Password connection can be made for it.
 */

/**
 * Connect a client: the endpoint first, then each client's sign-in steps, with a
 * Password connection as the fallback. A fallback payload lives only in the mutation
 * result (gcTime 0); nothing persists it.
 *
 * @param {Object}           props
 * @param {Array<McpClient>} props.clients       Clients, from the status route.
 * @param {string}           props.endpoint      The site's MCP endpoint.
 * @param {boolean}          props.oauthReady    Whether clients can sign in through OAuth.
 * @param {boolean}          props.passwordReady Whether a Password connection can be created.
 */
export default function ConnectClient({
	clients,
	endpoint,
	oauthReady,
	passwordReady,
}) {
	const create = useCreateConnection();

	// The payload exists only as the mutation result; reset() discards it.
	if (create.data) {
		return (
			<OneTimeResult
				payload={create.data}
				onDone={() => create.reset()}
			/>
		);
	}

	return (
		<section className={styles.section}>
			<h4 className={styles.heading}>
				{__('Connect a client', 'modula-best-grid-gallery')}
			</h4>
			<p>
				{__(
					'Add this URL to your AI client. It signs in through this site, so no password is copied anywhere.',
					'modula-best-grid-gallery'
				)}
			</p>
			<CopyableCode code={endpoint} />
			{!oauthReady && (
				<p className={styles.muted}>
					{__(
						'Meet the requirements above before connecting a client.',
						'modula-best-grid-gallery'
					)}
				</p>
			)}
			<TabPanel
				className={styles.tabs}
				tabs={clients.map((client) => ({
					name: client.id,
					title: client.label,
				}))}
			>
				{(tab) => (
					<ClientSteps
						key={tab.name}
						client={clients.find(
							(client) => client.id === tab.name
						)}
						create={create}
						passwordReady={passwordReady}
					/>
				)}
			</TabPanel>
		</section>
	);
}

/**
 * One client's tab: its sign-in steps, then its password fallback.
 *
 * @param {Object}    props
 * @param {McpClient} props.client        Client shown in the tab.
 * @param {Object}    props.create        Shared create-connection mutation.
 * @param {boolean}   props.passwordReady Whether a Password connection can be created.
 */
function ClientSteps({ client, create, passwordReady }) {
	return (
		<div className={styles.clientSteps}>
			<h5 className={styles.subheading}>
				{__('Sign in with the URL', 'modula-best-grid-gallery')}
			</h5>
			{client.cloud && (
				<Notice status="info" isDismissible={false}>
					{sprintf(
						/* translators: %s: AI client name, such as ChatGPT */
						__(
							'Signing in from %s works only with a public site served over HTTPS: the connection comes from the internet, not from your computer.',
							'modula-best-grid-gallery'
						),
						client.label
					)}
				</Notice>
			)}
			<ol className={styles.steps}>
				{client.steps.map((step) => (
					<li key={step.text}>
						<p>{step.text}</p>
						{step.code && <CopyableCode code={step.code} />}
					</li>
				))}
			</ol>
			{client.has_fallback ? (
				<PasswordFallback
					client={client}
					create={create}
					ready={passwordReady}
				/>
			) : (
				<p className={styles.muted}>
					{sprintf(
						/* translators: %s: AI client name, such as ChatGPT */
						__(
							'%s connects only by signing in; it has no password option.',
							'modula-best-grid-gallery'
						),
						client.label
					)}
				</p>
			)}
		</div>
	);
}

/**
 * Use a password instead: confirm, then the server returns the one-time config.
 *
 * @param {Object}    props
 * @param {McpClient} props.client Client the password is for.
 * @param {Object}    props.create Shared create-connection mutation.
 * @param {boolean}   props.ready  Whether a Password connection can be created.
 */
function PasswordFallback({ client, create, ready }) {
	const [confirming, setConfirming] = useState(false);

	// Reset on both edges: the mutation is shared by every tab, so an earlier error must not carry over.
	const confirm = () => {
		create.reset();
		setConfirming(true);
	};

	const cancel = () => {
		setConfirming(false);
		create.reset();
	};

	if (!confirming) {
		return (
			<div className={styles.fallback}>
				<h5 className={styles.subheading}>
					{__('Use a password instead', 'modula-best-grid-gallery')}
				</h5>
				<p className={styles.muted}>
					{__(
						'For a client that cannot sign in, such as Claude Desktop with a local site or a script:',
						'modula-best-grid-gallery'
					)}
				</p>
				<div className={styles.buttons}>
					<Button
						variant="secondary"
						disabled={!ready}
						onClick={confirm}
					>
						{__('Create a password', 'modula-best-grid-gallery')}
					</Button>
				</div>
				{!ready && (
					<p className={styles.muted}>
						{__(
							'Password connections need the MCP Adapter and Application Passwords; see the requirements above.',
							'modula-best-grid-gallery'
						)}
					</p>
				)}
			</div>
		);
	}

	return (
		<div className={styles.fallback}>
			<p>
				{sprintf(
					/* translators: %s: MCP client name, such as Claude Code */
					__(
						'Create a password connection for %s? Modula adds an Application Password to the Modula agent and shows it once. The agent can use only Modula tools and cannot change site settings.',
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
					onClick={() => create.mutate(client.id)}
				>
					{__('Create connection', 'modula-best-grid-gallery')}
				</Button>
				<Button
					variant="tertiary"
					disabled={create.isPending}
					onClick={cancel}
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
	);
}

/** How to use each fallback config format, keyed by the format the server reports. */
const CONFIG_INTROS = {
	shell: () =>
		/* translators: %s: MCP client name, such as Claude Code */
		__(
			'Run this command in a terminal to add Modula to %s:',
			'modula-best-grid-gallery'
		),
	json: () =>
		/* translators: %s: MCP client name, such as Cursor */
		__(
			'Add this to the %s config file, merging it with any servers already there:',
			'modula-best-grid-gallery'
		),
	toml: () =>
		/* translators: %s: MCP client name, such as Codex */
		__('Add this to the %s config file:', 'modula-best-grid-gallery'),
	text: () =>
		/* translators: %s: MCP client name */
		__('Configure %s with these values:', 'modula-best-grid-gallery'),
};

const PLATFORM_LABELS = {
	macos: () => __('macOS', 'modula-best-grid-gallery'),
	windows: () => __('Windows', 'modula-best-grid-gallery'),
};

/**
 * The one-time config of a new Password connection.
 *
 * @param {Object}   props
 * @param {Object}   props.payload Create response: endpoint, username, password and the client's config.
 * @param {Function} props.onDone  Discards the payload.
 */
function OneTimeResult({ payload, onDone }) {
	const { config } = payload;
	const intro = CONFIG_INTROS[config.format] ?? CONFIG_INTROS.text;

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
			<p>{sprintf(intro(), config.app)}</p>
			<CopyableCode code={config.content} />
			{Object.keys(config.locations).length > 0 && (
				<ul className={styles.locations}>
					{Object.entries(config.locations).map(
						([platform, path]) => (
							<li key={platform}>
								{PLATFORM_LABELS[platform]?.() ?? platform}:{' '}
								<code>{path}</code>
							</li>
						)
					)}
				</ul>
			)}
			{config.note && <p>{config.note}</p>}
			<p className={styles.muted}>
				{__(
					'Calls through this connection run as the Modula agent. It can use only Modula tools and cannot change site settings.',
					'modula-best-grid-gallery'
				)}
			</p>
			<div className={styles.buttons}>
				<Button variant="tertiary" onClick={onDone}>
					{__('Done', 'modula-best-grid-gallery')}
				</Button>
			</div>
		</section>
	);
}

/**
 * A command, URL or config, shown as code with a Copy button.
 *
 * @param {Object} props
 * @param {string} props.code Text to show and copy.
 */
function CopyableCode({ code }) {
	const [copyStatus, setCopyStatus] = useState('');

	const copy = async () => {
		try {
			await window.navigator.clipboard.writeText(code);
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
		<div className={styles.copyable}>
			<pre className={styles.config}>
				<code>{code}</code>
			</pre>
			<div className={styles.buttons}>
				<Button variant="secondary" size="compact" onClick={copy}>
					{__('Copy', 'modula-best-grid-gallery')}
				</Button>
				{copyStatus && <span aria-live="polite">{copyStatus}</span>}
			</div>
		</div>
	);
}
