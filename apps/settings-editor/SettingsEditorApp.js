/**
 * Gallery settings v2 — app entry: loading/error states and WordPress component shell.
 */
import { useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Spinner, Notice } from '@wordpress/components';
import { useQueryClient } from '@tanstack/react-query';
import { useGallerySettingsV2Query } from './query/useGallerySettingsV2Query';
import {
	fetchGalleryBootstrapPayload,
	getGalleryBootstrapQueryKey,
} from './query/useGalleryBootstrapQuery';
import { useModulaSettingsEditorConfig } from './hooks/useModulaSettingsEditorConfig';
import GallerySettingsEditorLoaded from './components/GallerySettingsEditorLoaded';

export default function SettingsEditorApp() {
	const config = useModulaSettingsEditorConfig();
	const { galleryId } = config;
	const queryClient = useQueryClient();
	const isTakeover = Boolean(config.takeover);
	const showRestDebug = Boolean(config.showRestDebug);

	const { data, error, isPending, isError, isSuccess } =
		useGallerySettingsV2Query(galleryId);

	useEffect(() => {
		if (!galleryId || !isSuccess || !isTakeover) {
			return;
		}
		void queryClient.prefetchQuery({
			queryKey: getGalleryBootstrapQueryKey(galleryId),
			queryFn: () => fetchGalleryBootstrapPayload(galleryId),
		});
	}, [galleryId, isSuccess, isTakeover, queryClient]);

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
