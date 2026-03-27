/**
 * Modula Gallery - Justified grid layout
 *
 * Outputs pictures in a justified grid layout using in-house algorithm
 * and shared GalleryItem (hover effects, socials, etc.).
 *
 * Debug: add ?modula_layout_debug=1 to the page URL to show colored blocks
 * instead of images so you can see exactly how the layout is calculated.
 *
 * @package
 */

import { useSelector } from 'react-redux';
import GalleryItem from '../components/GalleryItem';
import { buildLayoutFlat } from '../utils/justifiedLayout';
import { useContainerWidth } from '../hooks/useContainerWidth';

const ROW_DEBUG_COLORS = [
	'#4a90d9',
	'#7ed321',
	'#bd10e0',
	'#f5a623',
	'#50e3c2',
	'#d0021b',
];

function getDebugColor(rowIndex) {
	return ROW_DEBUG_COLORS[rowIndex % ROW_DEBUG_COLORS.length] ?? '#999';
}

function isLayoutDebugMode() {
	if (typeof window === 'undefined') {
		return false;
	}
	return (
		new URLSearchParams(window.location.search).get(
			'modula_layout_debug'
		) === '1'
	);
}

export default function JustifiedGridLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);
	const { containerRef, containerWidth } = useContainerWidth(0);
	const layoutDebug = isLayoutDebugMode();

	const gutter = parseInt(config?.gutter ?? 10, 10);
	const marginPerTile = gutter / 2;
	const rowHeight = parseInt(config?.rowHeight ?? 180, 10);

	const layoutInput = (items || []).map((item) => {
		const w =
			Number(
				item?.imgAttributes?.width ??
					item?.itemAttributes?.['data-width'] ??
					item?.width ??
					0
			) || 1;
		const h =
			Number(
				item?.imgAttributes?.height ??
					item?.itemAttributes?.['data-height'] ??
					item?.height ??
					0
			) || 1;
		return {
			...item,
			src: item?.src || item?.thumbnail || item?.url,
			width: w,
			height: h,
			key: item?.id,
		};
	});

	const lastRowAlignment = config?.lastRow ?? 'justify';

	const flatLayout = buildLayoutFlat(layoutInput, {
		containerWidth,
		rowHeight,
		margin: marginPerTile,
		maxRows: config?.maxRows,
		lastRowAlignment,
	});

	// Compute visual row index: how flex actually wraps (item width + gutter per row)
	// so debug colors and "last in row" match what you see on screen.
	const imgMargin = 2 * marginPerTile;
	const flatLayoutWithVisualRow =
		containerWidth > 0 && flatLayout.length > 0
			? (() => {
					let visualRow = 0;
					let rowWidth = 0;
					return flatLayout.map((item) => {
						const needWidth = (item.viewportWidth ?? 0) + imgMargin;
						if (
							rowWidth + needWidth > containerWidth &&
							rowWidth > 0
						) {
							visualRow += 1;
							rowWidth = 0;
						}
						rowWidth += needWidth;
						return { ...item, visualRowIndex: visualRow };
					});
				})()
			: flatLayout.map((item, i) => ({
					...item,
					visualRowIndex: item.rowIndex ?? 0,
				}));

	const lastVisualRowIndex =
		flatLayoutWithVisualRow.length > 0
			? flatLayoutWithVisualRow[flatLayoutWithVisualRow.length - 1]
					.visualRowIndex
			: -1;
	const lastRowIndex = lastVisualRowIndex;

	const containerStyle = {
		width: '100%',
		minHeight: 0,
		boxSizing: 'border-box',
	};

	const rowCount = lastVisualRowIndex >= 0 ? lastVisualRowIndex + 1 : 0;

	return (
		<div
			ref={containerRef}
			className="modula-items modula-justified-grid"
			style={containerStyle}
		>
			{layoutDebug && (
				<div
					style={{
						padding: '8px 12px',
						background: '#1a1a1a',
						color: '#eee',
						fontSize: 12,
						fontFamily: 'monospace',
						marginBottom: 8,
						borderRadius: 4,
					}}
				>
					<strong>Layout debug</strong>
					{' · '}
					containerWidth={containerWidth}
					{' · '}
					rows={rowCount}
					{' · '}
					items={flatLayout.length}
					{' · '}
					gutter={gutter}
					{' · '}
					rowHeight={rowHeight}
					{' · '}
					lastRow={config?.lastRow ?? 'justify'}
				</div>
			)}
			<div
				style={{
					display: 'flex',
					flexWrap: 'wrap',
					minHeight: 0,
					width: '100%',
				}}
			>
				{flatLayoutWithVisualRow.map((layoutItem, i) => {
					const itemData = items?.[i];
					if (!itemData && !layoutDebug) {
						return null;
					}
					const slotWidth = layoutItem.viewportWidth;
					const slotHeight = layoutItem.scaledHeight;
					const nextItem = flatLayoutWithVisualRow[i + 1];
					const currentRowIndex =
						typeof layoutItem.visualRowIndex === 'number'
							? layoutItem.visualRowIndex
							: (layoutItem.rowIndex ?? 0);
					// Last in row: next item is on a different visual row (how flex wraps)
					const isLastInRow =
						!nextItem ||
						nextItem.visualRowIndex !== currentRowIndex;
					// Last item of every row that is NOT the last row should grow to fill width.
					// For the last row, only grow when setting is "justify".
					const isLastRow = currentRowIndex === lastRowIndex;
					const shouldGrowToFill =
						isLastInRow &&
						(currentRowIndex < lastRowIndex ||
							(isLastRow && lastRowAlignment === 'justify'));
					// Only apply marginLeft when it's a positive offset (last row center/right).
					// Justified rows use negative marginLeft in the algorithm; applying that in flex breaks the layout.
					const layoutMarginLeft =
						typeof layoutItem.marginLeft === 'number'
							? layoutItem.marginLeft
							: 0;
					const style = {
						width: slotWidth,
						height: slotHeight,
						minWidth: slotWidth,
						minHeight: slotHeight,
						maxHeight: slotHeight,
						margin: marginPerTile,
						position: 'relative',
						overflow: 'hidden',
						flexShrink: 0,
						boxSizing: 'border-box',
					};
					if (shouldGrowToFill) {
						// Last item in row grows to fill remaining width (handles measurement/rounding gaps)
						style.flexGrow = 1;
						style.maxWidth = 'none';
					} else {
						style.maxWidth = slotWidth;
					}
					if (layoutMarginLeft > 0) {
						style.marginLeft = marginPerTile + layoutMarginLeft;
					}

					if (layoutDebug) {
						return (
							<div
								key={`debug-${i}`}
								style={{
									...style,
									background: getDebugColor(currentRowIndex),
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									fontSize: 11,
									color: '#fff',
									textShadow: '0 0 2px #000',
									textAlign: 'center',
									padding: 4,
									boxSizing: 'border-box',
								}}
								title={`row ${currentRowIndex} · item ${i} · ${slotWidth}×${slotHeight}${shouldGrowToFill ? ' · grow' : ''}`}
							>
								<span style={{ wordBreak: 'break-all' }}>
									R{currentRowIndex} i{i}
									<br />
									{slotWidth}×{slotHeight}
									{shouldGrowToFill ? (
										<>
											<br />
											grow
										</>
									) : null}
								</span>
							</div>
						);
					}

					return (
						<div key={itemData.id ?? i} style={style}>
							<GalleryItem
								itemData={itemData}
								config={config}
								slotWidth={slotWidth}
								slotHeight={slotHeight}
								style={{
									position: 'absolute',
									inset: 0,
									width: '100%',
									height: '100%',
								}}
								className="modula-item"
							/>
						</div>
					);
				})}
			</div>
		</div>
	);
}
