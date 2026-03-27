/**
 * Modula Gallery - Creative gallery layout
 *
 * Uses packery-style bin-packing (generatePackeryTiles) for tile positions
 * and renders GalleryItem in each tile.
 *
 * @package
 */

import { useMemo } from '@wordpress/element';
import { useSelector } from 'react-redux';
import GalleryItem from '../components/GalleryItem';
import { useContainerWidth } from '../hooks/useContainerWidth';
import { generatePackeryTiles } from '../utils/packeryLayout';

export default function CreativeGalleryLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);
	const { containerRef, containerWidth } = useContainerWidth(0);

	const gutter = parseInt(config?.gutter ?? 0, 10);
	const randomFactor = Number(config?.randomFactor ?? 0);
	const height =
		config?.desktopHeight ?? config?.tabletHeight ?? config?.height ?? 800;

	const tiles = useMemo(() => {
		const count = Array.isArray(items) ? items.length : 0;
		if (count === 0 || containerWidth <= 0) {
			return [];
		}
		return generatePackeryTiles(containerWidth, height, count, {
			gutter,
			randomFactor,
		});
	}, [items, containerWidth, height, gutter, randomFactor]);

	return (
		<div
			ref={containerRef}
			className="modula-items modula-creative-gallery"
			style={{
				position: 'relative',
				width: '100%',
				height: tiles.length > 0 ? height : 'auto',
				minHeight: 0,
			}}
		>
			{Array.isArray(items) &&
				tiles.map((tile, i) => {
					const item = items[i];
					if (!item) {
						return null;
					}
					return (
						<div
							key={item.id}
							className="modula-item modula-item-tiled"
							style={{
								position: 'absolute',
								left: tile.left,
								top: tile.top,
								width: tile.width,
								height: tile.height,
								boxSizing: 'border-box',
								overflow: 'hidden',
							}}
						>
							<GalleryItem
								itemData={item}
								config={config}
								slotWidth={tile.width}
								slotHeight={tile.height}
								style={{
									position: 'absolute',
									inset: 0,
									width: '100%',
									height: '100%',
								}}
							/>
						</div>
					);
				})}
		</div>
	);
}
