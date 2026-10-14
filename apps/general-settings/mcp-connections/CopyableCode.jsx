import { useState } from '@wordpress/element';
import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import styles from './McpConnectionsPanel.module.scss';

/**
 * A command, URL or config, shown as code with a Copy button.
 *
 * @param {Object} props
 * @param {string} props.code Text to show and copy.
 */
export default function CopyableCode({ code }) {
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
