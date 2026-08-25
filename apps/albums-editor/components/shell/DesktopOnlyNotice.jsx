import { __ } from '@wordpress/i18n';
import { Icon, desktop } from '@wordpress/icons';
import { Button } from 'shared-ui';
import { useModulaAlbumsEditorConfig } from '../../hooks/useModulaAlbumsEditorConfig';
import { getAlbumListUrl } from '../../utils/albumAdminUrls';

/**
 * Full-screen gate shown when the takeover editor is opened on a phone or tablet.
 */
export default function DesktopOnlyNotice() {
	const config = useModulaAlbumsEditorConfig();
	const backUrl = getAlbumListUrl(config);

	return (
		<div
			className="modula-album-takeover__desktop-only modula-album-takeover__desktop-only--mounted"
			role="region"
			aria-labelledby="modula-desktop-only-title"
		>
			<div className="modula-album-takeover__desktop-only-inner">
				<span
					className="modula-album-takeover__desktop-only-icon"
					aria-hidden="true"
				>
					<Icon icon={desktop} size={48} />
				</span>
				<h1
					id="modula-desktop-only-title"
					className="modula-album-takeover__desktop-only-title"
				>
					{__('Desktop only', 'modula-pro')}
				</h1>
				<p className="modula-album-takeover__desktop-only-body">
					{__(
						'The album editor is a desktop experience. Open this page on a computer to continue.',
						'modula-pro'
					)}
				</p>
				<Button variant="primary" href={backUrl}>
					{__('Back', 'modula-pro')}
				</Button>
			</div>
		</div>
	);
}
