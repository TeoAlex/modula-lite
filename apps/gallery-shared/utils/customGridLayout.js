/**
 * Modula Gallery - Custom grid layout utils
 *
 * Pure functions: cell size, item pixel dimensions from grid units,
 * and 2D first-fit packer. Matches jQuery createCustomGallery logic.
 *
 * @package
 */

/**
 * Compute cell size (px) for one grid column.
 *
 * @param {number} containerWidth - Container width in px
 * @param {number} columns        - Number of columns (1-12)
 * @param {number} gutter         - Gutter between cells (px)
 * @return {number} Cell size in px
 */
export function computeCellSize(containerWidth, columns, gutter) {
	if (columns <= 0) {
		return 0;
	}
	if (gutter > 0) {
		return (containerWidth - gutter * (columns - 1)) / columns;
	}
	return Math.floor((containerWidth / columns) * 1000) / 1000;
}

/**
 * Columns and gutter for custom grid. Custom grid is intentionally non-responsive:
 * same column count and gutter at any container size so the layout looks identical
 * (only pixel dimensions scale). Ignores mobile/tablet column settings.
 *
 * @param {Object} config - Gallery config (columns, gutter, desktopGutter)
 * @return {{ columns: number, gutter: number, enableResponsive: boolean }}
 */
export function getResponsiveForCustomGrid(config) {
	return {
		columns: Math.max(1, parseInt(config?.columns ?? 12, 10)),
		gutter: parseInt(config?.desktopGutter ?? config?.gutter ?? 10, 10),
		enableResponsive: false,
	};
}

/**
 * Get pixel width/height for one item from grid units.
 * Mirrors jQuery createCustomGallery slot logic (data-width, data-height, responsive scaling).
 *
 * @param {Object} item            - Item with .width and .height (grid units)
 * @param {number} cellSize        - Cell size in px (from computeCellSize)
 * @param {number} columns         - Current columns (after responsive)
 * @param {number} gutter          - Gutter in px
 * @param {boolean} enableResponsive - Whether to scale grid units by columns/12
 * @return {{ width: number, height: number }}
 */
export function getItemPixelDimensions(item, cellSize, columns, gutter, enableResponsive) {
	let widthColumns = Math.min(12, Math.max(1, parseInt(item?.width ?? 2, 10)));
	let heightColumns = Math.max(1, parseInt(item?.height ?? 2, 10));

	if (enableResponsive) {
		const auxWidth = widthColumns;
		const auxHeight = heightColumns;
		if (columns === 1) {
			widthColumns = 1;
			heightColumns = Math.max(1, Math.round((widthColumns * auxHeight) / auxWidth));
		} else {
			widthColumns = Math.round((columns * auxWidth) / 12);
			if (widthColumns < 1) {
				widthColumns = 1;
			}
			heightColumns = Math.round((widthColumns * auxHeight) / auxWidth);
			if (heightColumns < 1) {
				heightColumns = 1;
			}
		}
	}

	const sizeRounded = Math.round(cellSize);
	const width =
		cellSize * widthColumns + gutter * (widthColumns - 1);
	const height =
		sizeRounded * heightColumns + gutter * (heightColumns - 1);

	return { width: Math.round(width), height: Math.round(height) };
}

/**
 * Check if two rectangles overlap (with optional gutter gap).
 *
 * @param {Object} a - { left, top, width, height }
 * @param {Object} b - { left, top, width, height }
 * @param {number} gutter - Minimum gap between rects
 * @return {boolean}
 */
function overlaps(a, b, gutter) {
	const gap = gutter || 0;
	return !(
		a.left + a.width + gap <= b.left ||
		b.left + b.width + gap <= a.left ||
		a.top + a.height + gap <= b.top ||
		b.top + b.height + gap <= a.top
	);
}

/**
 * Place one block at the first valid position (top-left preference).
 * Returns { left, top } or null if no valid position (should not happen with unbounded height).
 *
 * @param {number} w - Block width
 * @param {number} h - Block height
 * @param {Array<{ left, top, width, height }>} placed - Already placed rects
 * @param {number} containerWidth - Max X
 * @param {number} gutter - Gap between blocks
 * @return {{ left: number, top: number } | null}
 */
function findPosition(w, h, placed, containerWidth, gutter) {
	const candidates = [{ left: 0, top: 0 }];
	for (const rect of placed) {
		candidates.push({ left: rect.left + rect.width + gutter, top: rect.top });
		candidates.push({ left: rect.left, top: rect.top + rect.height + gutter });
	}
	// Sort by top then left (top-left first-fit)
	candidates.sort((a, b) => {
		if (a.top !== b.top) {
			return a.top - b.top;
		}
		return a.left - b.left;
	});

	const gap = typeof gutter === 'number' ? gutter : 0;
	for (const pos of candidates) {
		const left = Math.round(pos.left);
		const top = Math.round(pos.top);
		if (left + w > containerWidth) {
			continue;
		}
		const candidate = {
			left,
			top,
			width: w,
			height: h,
		};
		const hasOverlap = placed.some((r) => overlaps(r, candidate, gap));
		if (!hasOverlap) {
			return { left, top };
		}
	}
	return null;
}

/**
 * Pack rectangles in order using 2D first-fit (top-left preference).
 * Same order as Packery: place each block at first valid position.
 *
 * @param {number} containerWidth - Container width in px
 * @param {Array<{ width: number, height: number }>} dimensionsList - One entry per item, in order
 * @param {number} gutter - Gutter between blocks (px)
 * @return {Array<{ left: number, top: number, width: number, height: number }>}
 */
export function packCustomGrid(containerWidth, dimensionsList, gutter) {
	const placed = [];
	const result = [];
	const gap = typeof gutter === 'number' ? gutter : 0;
	const maxLeft = Math.max(0, Math.floor(containerWidth));

	for (const dim of dimensionsList) {
		const w = Math.max(0, Math.round(dim.width));
		const h = Math.max(0, Math.round(dim.height));
		const pos = findPosition(w, h, placed, containerWidth, gap);
		if (pos === null) {
			// Fallback: stack at (0, maxBottom)
			const maxBottom = placed.length
				? Math.max(...placed.map((r) => r.top + r.height))
				: 0;
			const top = maxBottom + gap;
			result.push({
				left: 0,
				top,
				width: w,
				height: h,
			});
			placed.push({
				left: 0,
				top,
				width: w,
				height: h,
			});
		} else {
			// Clamp left so we never exceed container width (avoids overflow from rounding)
			const left = Math.min(pos.left, maxLeft - w);
			result.push({
				left,
				top: pos.top,
				width: w,
				height: h,
			});
			placed.push({
				left,
				top: pos.top,
				width: w,
				height: h,
			});
		}
	}
	return result;
}
