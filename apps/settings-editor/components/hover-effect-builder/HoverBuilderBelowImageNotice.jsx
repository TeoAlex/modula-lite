/**
 * Warn when title/caption use below-image placement — hover builder preview cannot show them.
 */
import { Notice } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { isCaptionBelowImage } from '../../../gallery-shared/utils/captionPlacement';

/**
 * @param {Object|null|undefined} captions
 * @param {string|null|undefined} galleryType
 * @return {boolean}
 */
export function shouldShowHoverBuilderBelowImageNotice(captions, galleryType) {
	if (!isCaptionBelowImage(captions, galleryType)) {
		return false;
	}
	const hideTitle = captions?.hideTitle === true;
	const hideDescription = captions?.hideDescription === true;
	return !hideTitle || !hideDescription;
}

/**
 * @param {Object} props
 * @param {Object|null|undefined} props.captions Grouped captions settings.
 * @param {string|null|undefined} props.galleryType Gallery layout type.
 * @param {string} [props.className]
 */
export default function HoverBuilderBelowImageNotice({
	captions,
	galleryType,
	className = '',
}) {
	if (!shouldShowHoverBuilderBelowImageNotice(captions, galleryType)) {
		return null;
	}

	return (
		<Notice
			status="warning"
			isDismissible={false}
			className={[
				'modula-gallery-takeover__hover-builder-below-image-notice',
				className,
			]
				.filter(Boolean)
				.join(' ')}
		>
			{__(
				'Title and caption are set to display below the image, so they will not appear in this hover preview. Only card-level hover effects (overlay, zoom, frame, and similar) are shown here. To design hover effects for title and caption text, open Captions and set Content placement to Inside image.',
				'modula-best-grid-gallery'
			)}
		</Notice>
	);
}
