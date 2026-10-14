import { Button, Notice } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import CopyableCode from './CopyableCode';
import styles from './McpConnectionsPanel.module.scss';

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
 * The one-time config of a new or regenerated Password connection.
 *
 * @param {Object}   props
 * @param {Object}   props.payload Create or regenerate response: endpoint, username, password and the client's config.
 * @param {Function} props.onDone  Discards the payload.
 */
export default function OneTimeResult({ payload, onDone }) {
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
