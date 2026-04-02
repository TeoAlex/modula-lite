/**
 * Hidden wp.Uploader for .zip → runZipAttachmentPipeline (takeover UI).
 * Requires `media-upload` + global `wp.Uploader`, `jQuery`.
 */
import {
	forwardRef,
	useEffect,
	useImperativeHandle,
	useRef,
} from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import {
	parseUploadAttachmentId,
	runZipAttachmentPipeline,
} from '../api/galleryUploadApi';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';

/**
 * @typedef {{ openFileDialog: () => void }} TakeoverZipImporterHandle
 */

/**
 * @param {{
 *   galleryId: number,
 *   uploadPosition: string,
 *   deleteAfterUpload: boolean,
 *   onBusy: (busy: boolean) => void,
 *   onStatus: (message: string) => void,
 *   onSuccess: () => void,
 *   onError: (message: string) => void,
 * }} props
 * @param {import('@wordpress/element').Ref<TakeoverZipImporterHandle>} ref
 */
function TakeoverZipImporter(
	{
		galleryId,
		uploadPosition,
		deleteAfterUpload,
		onBusy,
		onStatus,
		onSuccess,
		onError,
	},
	ref
) {
	const browseRef = useRef(null);
	const containerRef = useRef(null);
	const galleryIdRef = useRef(galleryId);
	const uploadPositionRef = useRef(uploadPosition);
	const deleteRef = useRef(deleteAfterUpload);
	const onBusyRef = useRef(onBusy);
	const onStatusRef = useRef(onStatus);
	const onSuccessRef = useRef(onSuccess);
	const onErrorRef = useRef(onError);
	const { runPersistTask } = useTakeoverSaveStatus();
	const runPersistTaskRef = useRef(runPersistTask);
	useEffect(() => {
		runPersistTaskRef.current = runPersistTask;
	}, [runPersistTask]);

	useEffect(() => {
		galleryIdRef.current = galleryId;
	}, [galleryId]);
	useEffect(() => {
		uploadPositionRef.current = uploadPosition;
	}, [uploadPosition]);
	useEffect(() => {
		deleteRef.current = deleteAfterUpload;
	}, [deleteAfterUpload]);
	useEffect(() => {
		onBusyRef.current = onBusy;
	}, [onBusy]);
	useEffect(() => {
		onStatusRef.current = onStatus;
	}, [onStatus]);
	useEffect(() => {
		onSuccessRef.current = onSuccess;
	}, [onSuccess]);
	useEffect(() => {
		onErrorRef.current = onError;
	}, [onError]);

	useImperativeHandle(ref, () => ({
		openFileDialog: () => {
			const el = browseRef.current;
			if (el instanceof HTMLElement) {
				el.click();
			}
		},
	}));

	useEffect(() => {
		const Uploader = window.wp?.Uploader;
		const jQuery = window.jQuery;
		if (!Uploader || !jQuery) {
			return undefined;
		}
		const browseEl = browseRef.current;
		const containerEl = containerRef.current;
		if (!browseEl || !containerEl) {
			return undefined;
		}
		// eslint-disable-next-line new-cap
		const uploader = new Uploader({
			browser: jQuery(browseEl),
			container: jQuery(containerEl),
			params: {
				type: 'modula-gallery',
				action: 'modula_upload_zip',
				short: true,
			},
		});

		const onFileUploaded = async (_up, file, info) => {
			onBusyRef.current(true);
			try {
				const id = parseUploadAttachmentId(info.response);
				if (!id) {
					throw new Error(
						__(
							'Invalid upload response.',
							'modula-best-grid-gallery'
						)
					);
				}
				await runPersistTaskRef.current(async () => {
					await runZipAttachmentPipeline(galleryIdRef.current, id, {
						deleteFiles: deleteRef.current,
						uploadPosition: uploadPositionRef.current,
						onPhase: (phase) => {
							const labels = {
								unzip: __(
									'Extracting archive…',
									'modula-best-grid-gallery'
								),
								paths: __(
									'Validating folders…',
									'modula-best-grid-gallery'
								),
								files: __(
									'Finding image files…',
									'modula-best-grid-gallery'
								),
								import: __(
									'Importing images…',
									'modula-best-grid-gallery'
								),
							};
							onStatusRef.current(labels[phase] || '');
						},
						onImportProgress: (c, t) => {
							onStatusRef.current(`${c} / ${t}`);
						},
					});
				});
				onSuccessRef.current();
			} catch (e) {
				const msg =
					e?.message ||
					(typeof e === 'string'
						? e
						: __('ZIP import failed.', 'modula-best-grid-gallery'));
				onErrorRef.current(msg);
			} finally {
				onBusyRef.current(false);
			}
		};

		const onPluploadError = (_up, err) => {
			onErrorRef.current(
				err?.message || __('Upload failed.', 'modula-best-grid-gallery')
			);
			onBusyRef.current(false);
		};

		uploader.uploader.bind('FileUploaded', onFileUploaded);
		uploader.uploader.bind('Error', onPluploadError);

		return () => {
			uploader.uploader.unbind('FileUploaded', onFileUploaded);
			uploader.uploader.unbind('Error', onPluploadError);
			if (typeof uploader.uploader.destroy === 'function') {
				uploader.uploader.destroy();
			}
		};
	}, []);

	return (
		<div className="modula-takeover-zip-importer" aria-hidden="true">
			<div
				ref={containerRef}
				className="modula-takeover-zip-importer__container"
			/>
			<button
				type="button"
				ref={browseRef}
				className="modula-takeover-zip-importer__browse"
			>
				zip
			</button>
		</div>
	);
}

const ExportTakeoverZipImporter = forwardRef(TakeoverZipImporter);
ExportTakeoverZipImporter.displayName = 'TakeoverZipImporter';
export default ExportTakeoverZipImporter;
