/**
 * Modula Gallery - Custom grid layout (bin-packing + column-based dimensions)
 *
 * Uses item.width / item.height (grid units), responsive columns/gutter,
 * and a 2D packer for tile positions. Renders same structure as CreativeGalleryLayout.
 *
 * @package
 */

import { Fragment, useMemo } from '@wordpress/element';
import { useSelector } from 'react-redux';
import GalleryItem from '../components/GalleryItem';
import EditorPreviewPageBreakDivider from '../components/EditorPreviewPageBreakDivider';
import { useContainerWidth } from '../hooks/useContainerWidth';
import {
	computeCellSize,
	getItemPixelDimensions,
	getResponsiveForCustomGrid,
	packCustomGrid,
} from '../utils/customGridLayout';
import {
	galleryItemRowKey,
	splitItemsOnEditorPageBreaks,
} from '../utils/editorPreviewPageBreaks';

export default function CustomGridLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);
	const { containerRef, containerWidth } = useContainerWidth(0);

	const chunks = useMemo(
		() => splitItemsOnEditorPageBreaks(items),
		[items]
	);

	const pageSections = useMemo(() => {
		if (containerWidth <= 0) {
			return [];
		}
		const { columns, gutter, enableResponsive } =
			getResponsiveForCustomGrid(config);
		const cellSize = computeCellSize(containerWidth, columns, gutter);

		return chunks.map((chunk) => {
			if (!chunk.length) {
				return { chunk, tiles: [], containerHeight: 0 };
			}
			const dimensionsList = chunk.map((item) =>
				getItemPixelDimensions(
					item,
					cellSize,
					columns,
					gutter,
					enableResponsive
				)
			);
			const tiles = packCustomGrid(
				containerWidth,
				dimensionsList,
				gutter
			);
			const containerHeight =
				tiles.length === 0
					? 0
					: Math.max(...tiles.map((t) => t.top + t.height));
			return { chunk, tiles, containerHeight };
		});
	}, [chunks, containerWidth, config]);

	return (
		<div
			ref={containerRef}
			className="modula-items modula-custom-grid modula-custom-grid--editor-pages"
			style={{
				display: 'flex',
				flexDirection: 'column',
				gap: 0,
				width: '100%',
				minHeight: 0,
			}}
		>
			{pageSections.map((section, si) => (
				<Fragment key={si}>
					{si > 0 ? <EditorPreviewPageBreakDivider /> : null}
					<div
						style={{
							position: 'relative',
							width: '100%',
							height:
								section.tiles.length > 0
									? section.containerHeight
									: 'auto',
							minHeight: 0,
						}}
					>
						{section.tiles.map((tile, i) => {
							const item = section.chunk[i];
							if (!item) {
								return null;
							}
							const isHorizontal = tile.width > tile.height;
							return (
								<div
									key={`${si}-${galleryItemRowKey(item, i)}`}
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
				</Fragment>
			))}
		</div>
	);
}
