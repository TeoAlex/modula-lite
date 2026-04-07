/**
 * Gallery settings v2 — app entry: loading/error states and WordPress component shell.
 */
import { __ } from '@wordpress/i18n';
import { Spinner, Notice } from '@wordpress/components';
import { useGallerySettingsV2Query } from './query/useGallerySettingsV2Query';
import { useModulaSettingsEditorConfig } from './hooks/useModulaSettingsEditorConfig';
import GallerySettingsEditorLoaded from './components/GallerySettingsEditorLoaded';

export default function SettingsEditorApp() {
	const config = useModulaSettingsEditorConfig();
	const { galleryId } = config;
	const isTakeover = Boolean(config.takeover);
	const showRestDebug = Boolean(config.showRestDebug);

	const { data, error, isPending, isError, isSuccess } =
		useGallerySettingsV2Query(galleryId);

	if (!galleryId) {
		return (
			<Notice status="warning" isDismissible={false}>
				{__(
					'Save the gallery as a draft first to load settings (v2).',
					'modula-best-grid-gallery'
				)}
			</Notice>
		);
	}

	const errorMessage =
		isError && (error?.message || error?.data?.message || String(error));

	return (
		<div className="modula-settings-editor__app">
			{isPending && (
				<div
					className="modula-settings-editor__status"
					role="status"
					aria-live="polite"
					aria-busy="true"
				>
					<Spinner />
					<span>
						{__('Loading settings…', 'modula-best-grid-gallery')}
					</span>
				</div>
			)}
			{isError && (
				<Notice status="error" isDismissible={false}>
					{errorMessage}
				</Notice>
			)}
			{isSuccess && data && (
				<>
					<GallerySettingsEditorLoaded
						galleryId={galleryId}
						groupedPayload={data}
					/>
					{!isTakeover && showRestDebug && (
						<details className="modula-settings-editor__raw">
							<summary>
								{__(
									'Raw REST payload (debug)',
									'modula-best-grid-gallery'
								)}
							</summary>
							<pre className="modula-settings-editor__raw-pre">
								{JSON.stringify(data, null, 2)}
							</pre>
						</details>
					)}
				</>
			)}
		</div>
	);
}
