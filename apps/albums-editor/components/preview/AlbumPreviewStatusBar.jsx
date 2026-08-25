/**
 * Canvas chrome status bar — layout facts for the album preview stage.
 */
import { Fragment } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useAlbumSettingsFormBundle } from '../../form/AlbumSettingsFormContext';
import { buildAlbumPreviewStatusBarFacts } from '../../utils/buildAlbumPreviewStatusBarFacts';

/**
 * @param {{
 *   previewViewport?: 'desktop'|'tablet'|'mobile',
 * }} props
 */
export default function AlbumPreviewStatusBar({ previewViewport = 'desktop' }) {
	const { form } = useAlbumSettingsFormBundle();

	return (
		<div
			className="modula-album-takeover__status-bar"
			role="status"
			aria-live="polite"
		>
			<form.Subscribe selector={(s) => s.values}>
				{(values) => {
					const facts = buildAlbumPreviewStatusBarFacts({
						values: values || {},
						previewViewport,
					});

					return (
						<>
							{facts.map((fact, index) => (
								<Fragment key={`${index}-${fact}`}>
									{index > 0 ? (
										<span
											className="modula-album-takeover__status-bar-sep"
											aria-hidden="true"
										>
											·
										</span>
									) : null}
									<span className="modula-album-takeover__status-bar-fact">
										{fact}
									</span>
								</Fragment>
							))}
						</>
					);
				}}
			</form.Subscribe>
		</div>
	);
}
