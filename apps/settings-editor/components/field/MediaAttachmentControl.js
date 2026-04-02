/**
 * Attachment ID via settings; pick/upload through WP Media; preview URL from REST.
 */

import { __ } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import { Button, Flex, FlexItem } from '@wordpress/components';

/**
 * @param {Object}   props
 * @param {*}        props.value
 * @param {Function} props.onChange
 * @param {boolean}  props.disabled
 * @param {Object}   props.control
 */
export default function MediaAttachmentControl({
	value,
	onChange,
	disabled,
	control,
}) {
	const [previewUrl, setPreviewUrl] = useState('');

	const attachmentId = (() => {
		const n = parseInt(value, 10);
		return Number.isFinite(n) && n > 0 ? n : 0;
	})();

	useEffect(() => {
		if (!attachmentId) {
			setPreviewUrl('');
			return;
		}
		let cancelled = false;
		apiFetch({ path: `/wp/v2/media/${attachmentId}` })
			.then((media) => {
				if (
					!cancelled &&
					media &&
					typeof media.source_url === 'string'
				) {
					setPreviewUrl(media.source_url);
				}
			})
			.catch(() => {
				if (!cancelled) {
					setPreviewUrl('');
				}
			});
		return () => {
			cancelled = true;
		};
	}, [attachmentId]);

	const wpGlobal = typeof window !== 'undefined' ? window.wp : null;
	if (!wpGlobal?.media) {
		return (
			<p className="modula-settings-editor__media-attachment-fallback">
				{__(
					'WordPress media scripts are not loaded. Reload the page or contact your administrator.',
					'modula-best-grid-gallery'
				)}
			</p>
		);
	}

	const libraryOpts =
		control.libraryType === 'image' ? { type: 'image' } : {};

	const title =
		typeof control.mediaFrameTitle === 'string'
			? control.mediaFrameTitle
			: __('Choose media', 'modula-best-grid-gallery');
	const selectText =
		typeof control.selectButtonLabel === 'string'
			? control.selectButtonLabel
			: __('Use this file', 'modula-best-grid-gallery');
	const replaceText =
		typeof control.replaceButtonLabel === 'string'
			? control.replaceButtonLabel
			: __('Replace', 'modula-best-grid-gallery');
	const removeText =
		typeof control.removeButtonLabel === 'string'
			? control.removeButtonLabel
			: __('Remove', 'modula-best-grid-gallery');

	const openFrame = () => {
		if (disabled) {
			return;
		}
		const frame = wpGlobal.media({
			title,
			button: { text: selectText },
			library: libraryOpts,
			multiple: false,
		});
		frame.on('select', () => {
			const att = frame.state().get('selection').first().toJSON();
			const id = parseInt(att.id, 10);
			onChange(Number.isFinite(id) && id > 0 ? id : 0);
		});
		frame.open();
	};

	return (
		<div className="modula-settings-editor__media-attachment">
			{previewUrl ? (
				<div className="modula-settings-editor__media-attachment-preview">
					<img src={previewUrl} alt="" decoding="async" />
				</div>
			) : null}
			<Flex gap={2} wrap>
				<FlexItem>
					{attachmentId ? (
						<Button
							variant="secondary"
							onClick={openFrame}
							disabled={disabled}
						>
							{replaceText}
						</Button>
					) : (
						<Button
							variant="primary"
							onClick={openFrame}
							disabled={disabled}
						>
							{selectText}
						</Button>
					)}
				</FlexItem>
				{attachmentId ? (
					<FlexItem>
						<Button
							isDestructive
							variant="tertiary"
							onClick={() => !disabled && onChange(0)}
							disabled={disabled}
						>
							{removeText}
						</Button>
					</FlexItem>
				) : null}
			</Flex>
		</div>
	);
}
