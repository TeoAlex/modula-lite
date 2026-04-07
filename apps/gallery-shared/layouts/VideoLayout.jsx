/**
 * Modula Gallery - Video layout (simple items list; video-specific UI can be added later)
 *
 * @package
 */

import { useSelector } from 'react-redux';
import GalleryItem from '../components/GalleryItem';
import { galleryItemRowKey } from '../utils/editorPreviewPageBreaks';

export default function VideoLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);

	return (
		<div className="modula-items modula-video">
			{Array.isArray(items) &&
				items.map((item, idx) => (
					<GalleryItem
						key={galleryItemRowKey(item, idx)}
						itemData={item}
						config={config}
					/>
				))}
		</div>
	);
}
