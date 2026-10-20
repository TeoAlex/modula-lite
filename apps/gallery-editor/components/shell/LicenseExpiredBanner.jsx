/**
 * Canvas banner while this site's Modula PRO license has expired: in
 * renewal grace (its features still work) and after it. The state is the
 * license card's (`licenseState`, from Compatible Pro's licensing).
 */
import { __ } from '@wordpress/i18n';
import { Button, LockIcon } from 'admin-ui';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import { licenseRenewHref } from '../../logic/liteUpsell';

/**
 * @param {unknown} state `licenseState` from the editor config.
 * @return {string} What the banner says under its title, '' when the license has not expired.
 */
function expiredLine(state) {
	switch (state) {
		case 'renewal_grace':
			return __(
				'Your PRO features still work for a short while. Renew to keep them.',
				'modula-best-grid-gallery'
			);
		case 'expired':
			return __(
				'PRO features are locked until you renew.',
				'modula-best-grid-gallery'
			);
		default:
			return '';
	}
}

export default function LicenseExpiredBanner() {
	const editor = useModulaSettingsEditorConfig();
	const line = expiredLine(editor.licenseState);
	if (line === '') {
		return null;
	}
	return (
		<div className="modula-takeover__license-expired" role="status">
			<span
				className="modula-takeover__license-expired-lock"
				aria-hidden="true"
			>
				<LockIcon />
			</span>
			<div className="modula-takeover__license-expired-text">
				<strong>
					{__('PRO license expired', 'modula-best-grid-gallery')}
				</strong>
				<span>{line}</span>
			</div>
			<Button
				variant="primary"
				href={licenseRenewHref(editor)}
				target="_blank"
				rel="noopener noreferrer"
			>
				{__('Renew PRO', 'modula-best-grid-gallery')}
				<span className="modula-admin-sr-only">
					{__('(opens in a new tab)', 'modula-best-grid-gallery')}
				</span>
			</Button>
		</div>
	);
}
