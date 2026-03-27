/**
 * Modula Gallery - Base layout (simple list of items)
 *
 * @package
 */

import { useSelector } from 'react-redux';
import GalleryItem from '../components/GalleryItem';

export default function BaseLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);

	return (
		<div className="modula-items">
			{Array.isArray(items) &&
				items.map((item) => (
					<GalleryItem
						key={item.id}
						itemData={item}
						config={config}
					/>
				))}
		</div>
	);
}
