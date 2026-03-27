/**
 * Modula Gallery - Masonry layout (react-responsive-masonry)
 *
 * @package
 */

import { useSelector } from 'react-redux';
import Masonry from 'react-responsive-masonry';
import GalleryItem from '../components/GalleryItem';

export default function MasonryLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);

	return (
		<Masonry
			className="modula-items modula-masonry-react"
			columnsCount={config?.columns || 3}
			gutter={config?.gutter || undefined}
		>
			{Array.isArray(items) &&
				items.map((item) => (
					<GalleryItem
						key={item.id}
						itemData={item}
						config={config}
					/>
				))}
		</Masonry>
	);
}
