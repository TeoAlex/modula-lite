import { Button, Notice } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import CopyableCode from './CopyableCode';
import { configIntro, platformLabel } from './connectionLabels';
import styles from './McpConnectionsPanel.module.scss';

/**
 * The one-time config of a new or regenerated Password connection.
 *
 * @param {Object}   props
 * @param {Object}   props.payload Create or regenerate response: endpoint, username, password and the client's config.
 * @param {Function} props.onDone  Discards the payload.
 */
export default function OneTimeResult({ payload, onDone }) {
	const { config } = payload;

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
			<p>{configIntro(config)}</p>
			<CopyableCode code={config.content} />
			{Object.keys(config.locations).length > 0 && (
				<ul className={styles.locations}>
					{Object.entries(config.locations).map(
						([platform, path]) => (
							<li key={platform}>
								{platformLabel(platform)}: <code>{path}</code>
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
