import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * @param {string} text
 * @return {Promise<void>}
 */
async function copyText(text) {
	if (navigator.clipboard?.writeText) {
		await navigator.clipboard.writeText(text);
		return;
	}
	const ta = document.createElement('textarea');
	ta.value = text;
	ta.setAttribute('readonly', '');
	ta.style.position = 'fixed';
	ta.style.left = '-9999px';
	document.body.appendChild(ta);
	ta.select();
	try {
		document.execCommand('copy');
	} finally {
		document.body.removeChild(ta);
	}
}

/**
 * Read-only shortcode + copy control.
 *
 * @param {Object} props
 * @param {string} props.shortcode
 */
export function ShortcodeCell({ shortcode }) {
	const [copied, setCopied] = useState(false);

	if (!shortcode) {
		return '—';
	}

	return (
		<div className="modula-gallery-listing__shortcode">
			<code className="modula-gallery-listing__shortcode-text">
				{shortcode}
			</code>
			<button
				type="button"
				className="modula-gallery-listing__shortcode-copy"
				aria-label={__('Copy shortcode', 'modula-best-grid-gallery')}
				onClick={async () => {
					try {
						await copyText(shortcode);
						setCopied(true);
						window.setTimeout(() => setCopied(false), 1500);
					} catch (e) {
						// Ignore copy failures.
					}
				}}
			>
				{copied
					? __('Copied', 'modula-best-grid-gallery')
					: __('Copy', 'modula-best-grid-gallery')}
			</button>
		</div>
	);
}
