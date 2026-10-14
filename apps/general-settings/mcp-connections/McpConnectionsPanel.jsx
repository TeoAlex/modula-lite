import {
	Button,
	Dashicon,
	ExternalLink,
	Notice,
	Spinner,
} from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { useAdapterAction, useMcpStatus } from './useMcpStatus';
import ConnectClient from './ConnectClient';
import styles from './McpConnectionsPanel.module.scss';

function passwordsUnavailable(reason) {
	if (reason === 'https_required') {
		return __(
			'Application Passwords need HTTPS. Serve the site over HTTPS, or mark a development site as local (WP_ENVIRONMENT_TYPE).',
			'modula-best-grid-gallery'
		);
	}
	return __(
		'Application Passwords are turned off by a filter or another plugin.',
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
					<Requirements status={status} />
					<ConnectClient
						clients={status.clients}
						ready={status.can_connect}
					/>
				</>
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
				<Requirement met={passwords.available}>
					{passwords.available
						? __(
								'Application Passwords are available.',
								'modula-best-grid-gallery'
							)
						: passwordsUnavailable(passwords.reason)}
				</Requirement>
			</ul>
			<p className={styles.endpointRow}>
				{__('MCP endpoint:', 'modula-best-grid-gallery')}{' '}
				<code className={styles.endpoint}>{status.endpoint}</code>
			</p>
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
