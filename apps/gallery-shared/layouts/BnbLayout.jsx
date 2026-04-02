/**
 * Modula Gallery - BnB layout
 *
 * Top: one hero image (left, tall) + 2x2 grid of smaller images (right).
 * Bottom: uniform grid of remaining items (e.g. 6 per row).
 * Matches backend UI: modula_bnb_main_wrapper + modula_bnb_items_wrapper + grid.
 *
 * @package
 */

import { useSelector } from 'react-redux';
import GalleryItem from '../components/GalleryItem';
import { useContainerWidth } from '../hooks/useContainerWidth';

const FEATURED_COUNT = 5;
const GRID_COLUMNS = 6;

/**
 * Match .modula-bnb-featured: min-height min(45vw, 420px) for slot height estimates.
 *
 * @param {number} containerWidth
 * @return {number}
 */
function getBnbFeaturedBlockHeight(containerWidth) {
	if (typeof window !== 'undefined' && window.innerWidth > 0) {
		return Math.min(window.innerWidth * 0.45, 420);
	}
	return Math.min(Math.max(0, containerWidth) * 0.45, 420);
}

/**
 * Pixel slots aligned with CSS grid 2fr 1fr 1fr + inner 2×2 (see index.scss).
 * Used so srcset/sizes pick ~1:1 display density (avoids huge images + harsh downscale).
 *
 * @param {number} W
 * @param {number} g
 * @param {number} columns
 * @return {{ heroW: number, heroH: number, featuredW: number, featuredH: number, gridCell: number } | null}
 */
function computeBnbSlots(W, g, columns) {
	if (!W || W <= 0) {
		return null;
	}
	const trackSpace = W - 2 * g;
	if (trackSpace <= 0) {
		return null;
	}
	const heroW = (trackSpace * 2) / 4;
	const featuredW = trackSpace / 4;
	const H = Math.max(1, getBnbFeaturedBlockHeight(W));
	const featuredH = Math.max(1, (H - g) / 2);
	const heroH = H;
	const cols = Math.max(1, columns);
	const gridCell = Math.max(1, (W - (cols - 1) * g) / cols);
	return { heroW, heroH, featuredW, featuredH, gridCell };
}

export default function BnbLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);
	const { containerRef, containerWidth } = useContainerWidth(0);

	const list = Array.isArray(items) ? items : [];
	const gutter = parseInt(config?.gutter ?? 10, 10);
	const slots = computeBnbSlots(containerWidth, gutter, GRID_COLUMNS);

	const hero = list[0] ?? null;
	const featuredFour = list.slice(1, FEATURED_COUNT);
	const rest = list.slice(FEATURED_COUNT);

	return (
		<div
			className="modula-items modula-bnb"
			style={{ '--modula-bnb-gutter': `${gutter}px` }}
		>
			{(hero || featuredFour.length > 0) && (
				<div className="modula-bnb-featured">
					{hero && (
						<div className="modula-bnb-hero">
							<GalleryItem
								key={hero.id}
								itemData={hero}
								config={config}
								style={{
									position: 'absolute',
									inset: 0,
									width: '100%',
									height: '100%',
								}}
							/>
						</div>
					)}
					<div className="modula-bnb-featured-grid">
						{featuredFour.map((item) => (
							<div
								key={item.id}
								className="modula-bnb-featured-cell"
							>
								<GalleryItem
									itemData={item}
									config={config}
									style={{
										position: 'absolute',
										inset: 0,
										width: '100%',
										height: '100%',
									}}
								/>
							</div>
						))}
					</div>
				</div>
			)}

			{rest.length > 0 && (
				<div
					className="modula-bnb-grid"
					style={{
						gridTemplateColumns: `repeat(${GRID_COLUMNS}, 1fr)`,
					}}
				>
					{rest.map((item) => (
						<div key={item.id} className="modula-bnb-grid-cell">
							<GalleryItem
								itemData={item}
								config={config}
								style={{
									position: 'absolute',
									inset: 0,
									width: '100%',
									height: '100%',
								}}
							/>
						</div>
					))}
				</div>
			)}
		</div>
	);
}
