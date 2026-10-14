import {
	Button,
	Dashicon,
	ExternalLink,
	Notice,
	Spinner,
	ToggleControl,
} from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import {
	useAdapterAction,
	useConnectionSwitch,
	useMcpStatus,
} from './useMcpStatus';
import ConnectClient from './ConnectClient';
import ConnectionsList from './ConnectionsList';
import ActivityLog from './ActivityLog';
import styles from './McpConnectionsPanel.module.scss';

/** Error code Oauth::unmet() reports when the site is neither HTTPS nor local. */
const OAUTH_HTTPS_REQUIRED = 'modula_mcp_oauth_https_required';

// Application Passwords only back the password fallback; signing in through OAuth works without them.
function passwordsUnavailable(reason) {
	if (reason === 'https_required') {
		return __(
			'Password connections are unavailable: Application Passwords need HTTPS, or a site marked as local (WP_ENVIRONMENT_TYPE).',
			'modula-best-grid-gallery'
		);
	}
	return __(
		'Password connections are unavailable: Application Passwords are turned off by a filter or another plugin.',
		'modula-best-grid-gallery'
	);
}

export default function McpConnectionsPanel() {
	const { data: status, isPending, error } = useMcpStatus();

	if (isPending) {
		return <Spinner />;
	}

	if (error) {
		return (
			<Notice status="error" isDismissible={false}>
				{error.message ||
					__(
						'Could not load the MCP connection requirements.',
						'modula-best-grid-gallery'
					)}
			</Notice>
		);
	}

	return (
		<div className={styles.panel}>
			<p className={styles.intro}>
				{__(
					'Connect an AI client such as Claude Code or Cursor to Modula. Calls run as the Modula agent, which can use only Modula tools and cannot change site settings.',
					'modula-best-grid-gallery'
				)}
			</p>
			{status.multisite ? (
				<Notice status="warning" isDismissible={false}>
					{__(
						'MCP connections are not supported on multisite yet.',
						'modula-best-grid-gallery'
					)}
				</Notice>
			) : (
				<>
					<ConnectionSwitch enabled={status.connections_enabled} />
					<Requirements status={status} />
					<ConnectClient
						clients={status.clients}
						oauth={status.oauth}
						passwordReady={status.can_create_password}
					/>
					<ConnectionsList
						passwordReady={status.can_create_password}
					/>
					<ActivityLog />
				</>
			)}
		</div>
	);
}

/**
 * Allow AI clients to connect. Off refuses every connection but keeps them all,
 * so turning it back on restores them without reconnecting.
 *
 * @param {Object}  props
 * @param {boolean} props.enabled Whether AI clients may connect now.
 */
function ConnectionSwitch({ enabled }) {
	const toggle = useConnectionSwitch();

	return (
		<div className={styles.section}>
			<ToggleControl
				__nextHasNoMarginBottom
				label={__(
					'Allow AI clients to connect',
					'modula-best-grid-gallery'
				)}
				help={
					enabled
						? __(
								'Connected clients can use Modula tools. Turn this off to stop every connection at once.',
								'modula-best-grid-gallery'
							)
						: __(
								'Every connection is refused, and clients cannot sign in. Connections are kept: turning this back on restores them without reconnecting.',
								'modula-best-grid-gallery'
							)
				}
				checked={enabled}
				disabled={toggle.isPending}
				onChange={(next) => toggle.mutate(next)}
			/>
			{toggle.isError && (
				<Notice status="error" isDismissible={false}>
					{toggle.error.message}
				</Notice>
			)}
		</div>
	);
}

function Requirements({ status }) {
	const supportedWordPress = status.adapter !== 'unsupported-wp';
	const passwords = status.application_passwords;

	return (
		<>
			<h4 className={styles.heading}>
				{__('Requirements', 'modula-best-grid-gallery')}
			</h4>
			<ul className={styles.requirements}>
				<Requirement met={supportedWordPress}>
					{supportedWordPress
						? sprintf(
								/* translators: %s: WordPress version */
								__('WordPress %s', 'modula-best-grid-gallery'),
								status.wordpress.version
							)
						: sprintf(
								/* translators: 1: installed WordPress version, 2: required WordPress version */
								__(
									'This site runs WordPress %1$s. MCP connections need WordPress %2$s or newer.',
									'modula-best-grid-gallery'
								),
								status.wordpress.version,
								status.wordpress.required
							)}
				</Requirement>
				{supportedWordPress && <AdapterRequirement status={status} />}
				{status.oauth.reason === OAUTH_HTTPS_REQUIRED && (
					<Requirement met={false}>
						{__(
							'AI clients sign in over HTTPS. Serve the site over HTTPS, or mark a development site as local (WP_ENVIRONMENT_TYPE).',
							'modula-best-grid-gallery'
						)}
					</Requirement>
				)}
				<Requirement met={passwords.available}>
					{passwords.available
						? __(
								'Application Passwords are available for password connections.',
								'modula-best-grid-gallery'
							)
						: passwordsUnavailable(passwords.reason)}
				</Requirement>
			</ul>
		</>
	);
}

function AdapterRequirement({ status }) {
	if (status.adapter === 'active') {
		return (
			<Requirement met>
				{__('The MCP Adapter is active.', 'modula-best-grid-gallery')}
			</Requirement>
		);
	}

	const missing = status.adapter === 'missing';
	const allowed = missing
		? status.can_install && status.can_activate
		: status.can_activate;

	return (
		<Requirement met={false}>
			{missing
				? __(
						'The MCP Adapter plugin is not installed.',
						'modula-best-grid-gallery'
					)
				: __(
						'The MCP Adapter plugin is installed but not active.',
						'modula-best-grid-gallery'
					)}
			{allowed ? (
				<AdapterButton action={missing ? 'install' : 'activate'} />
			) : (
				<ManualAdapter pluginUrl={status.plugin_url} />
			)}
		</Requirement>
	);
}

function AdapterButton({ action }) {
	const mutation = useAdapterAction(action);

	return (
		<div className={styles.action}>
			<Button
				variant="primary"
				isBusy={mutation.isPending}
				disabled={mutation.isPending}
				onClick={() => mutation.mutate()}
			>
				{action === 'install'
					? __('Install & activate', 'modula-best-grid-gallery')
					: __('Activate', 'modula-best-grid-gallery')}
			</Button>
			{mutation.isError && (
				<Notice status="error" isDismissible={false}>
					{mutation.error.message}
				</Notice>
			)}
		</div>
	);
}

function ManualAdapter({ pluginUrl }) {
	return (
		<p className={styles.action}>
			{__(
				'Your account cannot install or activate plugins. Ask an administrator who can, or get the plugin from wordpress.org:',
				'modula-best-grid-gallery'
			)}{' '}
			<ExternalLink href={pluginUrl}>
				{__('MCP Adapter', 'modula-best-grid-gallery')}
			</ExternalLink>
		</p>
	);
}

function Requirement({ met, children }) {
	return (
		<li className={met ? styles.met : styles.unmet}>
			<Dashicon icon={met ? 'yes-alt' : 'warning'} />
			<div className={styles.requirementBody}>{children}</div>
		</li>
	);
}
