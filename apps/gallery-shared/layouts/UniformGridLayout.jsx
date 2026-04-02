/**
 * Modula Gallery — Uniform grid layout (equal-sized cells via CSS Grid)
 *
 * Fixed column count (2–12), gap from settings; each cell uses the same dimensions.
 * Default: square tiles via CSS --modula-uniform-aspect: 1 / 1 (see index.scss).
 * Later: set --modula-uniform-aspect on this root (e.g. 4 / 3) from gallery settings.
 * Optional fixed row height from config.desktopHeight via ?modula_uniform_mode=fixed (debug).
 *
 * @package
 */

import { useMemo } from '@wordpress/element';
import { useSelector } from 'react-redux';
import GalleryItem from '../components/GalleryItem';

/**
 * @return {'square'|'fixed'}
 */
function readUniformModeFromUrl() {
	if (typeof window === 'undefined') {
		return 'square';
	}
	try {
		const q = new URLSearchParams(window.location.search || '');
		const m = (q.get('modula_uniform_mode') || '').toLowerCase();
		if (m === 'fixed' || m === 'height') {
			return 'fixed';
		}
	} catch {
		// ignore
	}
	return 'square';
}

/**
 * @param {number} n
 * @param {number} min
 * @param {number} max
 * @return {number}
 */
function clampInt(n, min, max) {
	const v = Math.round(Number(n));
	if (!Number.isFinite(v)) {
		return min;
	}
	return Math.min(max, Math.max(min, v));
}

export default function UniformGridLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);

	const mode = useMemo(() => readUniformModeFromUrl(), []);
	const responsive = !!config?.enableResponsive;

	const colsDesktop = clampInt(config?.columns ?? 4, 2, 12);
	const colsTablet = responsive
		? clampInt(config?.tabletColumns ?? 2, 1, 12)
		: colsDesktop;
	const colsMobile = responsive
		? clampInt(config?.mobileColumns ?? 1, 1, 12)
		: colsDesktop;

	const gutter = Number(config?.gutter);
	const gapPx = Number.isFinite(gutter) ? gutter : 10;
	const cellH = clampInt(config?.desktopHeight ?? config?.height ?? 280, 40, 2000);

	const gridClass =
		mode === 'fixed'
			? 'modula-items modula-uniform-grid modula-uniform-grid--fixed-height'
			: 'modula-items modula-uniform-grid';

	return (
		<div
			className={gridClass}
			style={{
				'--modula-uniform-cols': colsDesktop,
				'--modula-uniform-cols-tablet': colsTablet,
				'--modula-uniform-cols-mobile': colsMobile,
				'--modula-uniform-gap': `${gapPx}px`,
				'--modula-uniform-cell-h': `${cellH}px`,
			}}
		>
			{Array.isArray(items) &&
				items.map((item) =>
					item?.editorPageBreak ? (
						<div
							key={item.id}
							className="modula-uniform-grid__cell modula-uniform-grid__cell--page-break"
						>
							<GalleryItem
								itemData={item}
								config={config}
								fillSlot
								imageWrapperClass="modula-uniform-grid__media"
							/>
						</div>
					) : (
						<div key={item.id} className="modula-uniform-grid__cell">
							<GalleryItem
								itemData={item}
								config={config}
								fillSlot
								imageWrapperClass="modula-uniform-grid__media"
							/>
						</div>
					)
				)}
		</div>
	);
}
