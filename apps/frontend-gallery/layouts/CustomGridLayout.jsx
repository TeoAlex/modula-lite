/**
 * Modula Gallery - Custom grid layout (bin-packing + column-based dimensions)
 *
 * Uses item.width / item.height (grid units), responsive columns/gutter,
 * and a 2D packer for tile positions. Renders same structure as CreativeGalleryLayout.
 *
 * @package
 */

import { useMemo } from '@wordpress/element';
import { useSelector } from 'react-redux';
import GalleryItem from '../components/GalleryItem';
import { useContainerWidth } from '../hooks/useContainerWidth';
import {
	computeCellSize,
	getItemPixelDimensions,
	getResponsiveForCustomGrid,
	packCustomGrid,
} from '../utils/customGridLayout';

export default function CustomGridLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);
	const { containerRef, containerWidth } = useContainerWidth(0);

	const tiles = useMemo(() => {
		if (!Array.isArray(items) || items.length === 0 || containerWidth <= 0) {
			return [];
		}
		const { columns, gutter, enableResponsive } = getResponsiveForCustomGrid(config);
		const cellSize = computeCellSize(containerWidth, columns, gutter);
		const dimensionsList = items.map((item) =>
			getItemPixelDimensions(item, cellSize, columns, gutter, enableResponsive)
		);
		return packCustomGrid(containerWidth, dimensionsList, gutter);
	}, [items, containerWidth, config]);

	const containerHeight = useMemo(() => {
		if (tiles.length === 0) {
			return 0;
		}
		return Math.max(...tiles.map((t) => t.top + t.height));
	}, [tiles]);

	return (
		<div
			ref={containerRef}
			className="modula-items modula-custom-grid"
			style={{
				position: 'relative',
				width: '100%',
				height: tiles.length > 0 ? containerHeight : 'auto',
				minHeight: 0,
			}}
		>
			{Array.isArray(items) &&
				tiles.map((tile, i) => {
					const item = items[i];
					if (!item) {
						return null;
					}
					const isHorizontal = tile.width > tile.height;
					return (
						<div
							key={item.id}
							className={`modula-item modula-item-tiled ${isHorizontal ? 'tile-h' : 'tile-v'}`}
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
								fillSlot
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
