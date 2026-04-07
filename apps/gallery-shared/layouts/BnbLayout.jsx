/**
 * Modula Gallery - BnB layout
 *
 * Top: one hero image (left, tall) + 2x2 grid of smaller images (right).
 * Bottom: uniform grid of remaining items (e.g. 6 per row).
 * Matches backend UI: modula_bnb_main_wrapper + modula_bnb_items_wrapper + grid.
 *
 * On the public front, extra images stay off-layout (CSS); in the settings-editor
 * preview they are shown below with a “Hidden” overlay like classic Pro metabox.
 *
 * @package
 */

import { __ } from '@wordpress/i18n';
import { useSelector } from 'react-redux';
import GalleryItem from '../components/GalleryItem';
import { galleryItemRowKey } from '../utils/editorPreviewPageBreaks';
import { useContainerWidth } from '../hooks/useContainerWidth';

const FEATURED_COUNT = 5;
const GRID_COLUMNS = 6;

export default function BnbLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);
	const isSettingsEditorPreview = useSelector(
		(s) =>
			s.gallery.metadata?.displayContext === 'settings-editor-preview'
	);
	const { containerRef } = useContainerWidth(0);

	const list = Array.isArray(items) ? items : [];
	const gutter = parseInt(config?.gutter ?? 10, 10);

	const hero = list[0] ?? null;
	const featuredFour = list.slice(1, FEATURED_COUNT);
	const rest = list.slice(FEATURED_COUNT);

	const rootClass = [
		'modula-items',
		'modula-bnb',
		isSettingsEditorPreview && rest.length > 0
			? 'modula-bnb--editor-preview-extras'
			: '',
	]
		.filter(Boolean)
		.join(' ');

	return (
		<div
			ref={containerRef}
			className={rootClass}
			style={{ '--modula-bnb-gutter': `${gutter}px` }}
		>
			{(hero || featuredFour.length > 0) && (
				<div className="modula-bnb-featured">
					{hero && (
						<div className="modula-bnb-hero">
							<GalleryItem
								key={galleryItemRowKey(hero, 0)}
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
						{featuredFour.map((item, fi) => (
							<div
								key={galleryItemRowKey(item, fi + 1)}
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
					{rest.map((item, ri) => (
						<div
							key={galleryItemRowKey(item, ri + FEATURED_COUNT)}
							className="modula-bnb-grid-cell"
						>
							{isSettingsEditorPreview ? (
								<div
									className="modula-bnb-lightbox-only-overlay"
									aria-hidden="true"
								>
									<span className="modula-bnb-lightbox-only-overlay__label">
										{__('Hidden', 'modula-best-grid-gallery')}
									</span>
									<span className="modula-bnb-lightbox-only-overlay__hint">
										{__(
											'Not shown in the BnB grid; opens in the lightbox.',
											'modula-best-grid-gallery'
										)}
									</span>
								</div>
							) : null}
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
