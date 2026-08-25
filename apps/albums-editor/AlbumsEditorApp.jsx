/**
 * Album settings v2 — app entry: loading/error states and WordPress component shell.
 */
import { __ } from '@wordpress/i18n';
import { Spinner, Notice } from '@wordpress/components';
import { useMemo, useLayoutEffect } from '@wordpress/element';
import { DESKTOP_EDITOR_MEDIA_QUERY } from './constants/desktopEditorViewport';
import { useAlbumSettingsV2Query } from './query/useAlbumSettingsV2Query';
import { useModulaAlbumsEditorConfig } from './hooks/useModulaAlbumsEditorConfig';
import { useMatchMedia } from './hooks/useMatchMedia';
import { resolveAlbumAdminPostId } from './utils/resolveAlbumAdminPostId';
import { syncAlbumAdminEditUrl } from './utils/syncAlbumAdminEditUrl';
import AlbumSettingsEditorLoaded from './components/shell/AlbumSettingsEditorLoaded';
import DesktopOnlyNotice from './components/shell/DesktopOnlyNotice';
import SettingsEditorErrorBoundary from './components/shell/SettingsEditorErrorBoundary';
import {
	SettingsEditorAppearanceProvider,
	useSettingsEditorAppearance,
} from './context/SettingsEditorAppearanceContext';

export default function AlbumsEditorApp() {
	return (
		<SettingsEditorAppearanceProvider>
			<AlbumsEditorAppInner />
		</SettingsEditorAppearanceProvider>
	);
}

function AlbumsEditorAppInner() {
	const { appearance } = useSettingsEditorAppearance();
	const config = useModulaAlbumsEditorConfig();
	const albumId = useMemo(() => resolveAlbumAdminPostId(config), [config]);
	const isDesktopEditor = useMatchMedia(DESKTOP_EDITOR_MEDIA_QUERY);

	useLayoutEffect(() => {
		if (albumId > 0) {
			syncAlbumAdminEditUrl(albumId);
		}
	}, [albumId]);

	const { data, error, isPending, isError, isSuccess } =
		useAlbumSettingsV2Query(isDesktopEditor ? albumId : 0);

	if (!isDesktopEditor) {
		return (
			<div
				className="modula-albums-editor__app"
				data-appearance={appearance}
			>
				<DesktopOnlyNotice />
			</div>
		);
	}

	if (!albumId) {
		return (
			<Notice status="warning" isDismissible={false}>
				{__(
					'Save the album first to load settings (v2).',
					'modula-pro'
				)}
			</Notice>
		);
	}

	const errorMessage =
		isError && (error?.message || error?.data?.message || String(error));

	return (
		<div
			className="modula-albums-editor__app"
			data-appearance={appearance}
		>
			<SettingsEditorErrorBoundary>
				{isPending && (
					<div
						className="modula-albums-editor__status"
						role="status"
						aria-live="polite"
						aria-busy="true"
					>
						<Spinner />
						<span>
							{__('Loading settings…', 'modula-pro')}
						</span>
					</div>
				)}
				{isError && (
					<Notice status="error" isDismissible={false}>
						{errorMessage}
					</Notice>
				)}
				{isSuccess && data && (
					<AlbumSettingsEditorLoaded
						albumId={albumId}
						groupedPayload={data}
					/>
				)}
			</SettingsEditorErrorBoundary>
		</div>
	);
}
