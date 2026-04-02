/**
 * Presentational shell: picture, img, overlay — shared by GalleryItem and SliderItem.
 *
 * @package
 */

import { mergeReactClassNameProps } from '../utils/attributeUtils';

/**
 * @param {Object}                    props
 * @param {Object}                    props.vm                    - Non-null view model from getGalleryItemViewModel.
 * @param {string}                    [props.imageWrapperClass]   - e.g. modula-slider-image-wrapper (slider layout).
 * @param {import('react').ReactNode} [props.beforeImage]         - Markup before &lt;picture&gt; (slider captions top).
 * @param {import('react').ReactNode} [props.afterImage]          - Markup after &lt;picture&gt; (slider captions bottom).
 * @param {import('react').ReactNode} [props.previewAdminToolbar] - Settings-editor hover actions above overlays.
 */
export default function GalleryItemMarkup({
	vm,
	imageWrapperClass = '',
	beforeImage = null,
	afterImage = null,
	previewAdminToolbar = null,
}) {
	const {
		item,
		style,
		itemAttrs,
		itemClasses,
		linkAttrs,
		linkHref,
		showLink,
		linkClasses,
		imageSrc,
		effectiveSizes,
		pictureAbsoluteFill,
		hasFocalCrop,
		fallbackSource,
		imgAttrs,
	} = vm;

	const pictureClassName = [
		'modula-item-picture',
		hasFocalCrop ? 'modula-item-picture--focal-crop' : '',
	]
		.filter(Boolean)
		.join(' ');

	/** Fancyapps sets slide width via --f-carousel-slide-width on .f-carousel__slide; inline 100% would override it. */
	const isCarouselSlide = itemClasses.includes('f-carousel__slide');
	return (
		<div
			{...itemAttrs}
			style={{
				position: 'relative',
				...(isCarouselSlide ? {} : { width: '100%' }),
				...style,
			}}
		>
			{showLink && (
				// eslint-disable-next-line jsx-a11y/anchor-is-valid, jsx-a11y/anchor-has-content -- empty anchor matches PHP tile/lightbox pattern
				<a
					{...mergeReactClassNameProps(linkAttrs, linkClasses)}
					href={linkHref || '#'}
				/>
			)}
			{imageSrc &&
				// Slider: wrapper + before/after picture mirrors Pro modula_slider_item_before_image / _after_image.
				(imageWrapperClass ? (
					<div className={imageWrapperClass}>
						{beforeImage}
						<picture
							id={`multi_picture_${item.id}`}
							className={pictureClassName}
							data-id={item.id}
							style={
								pictureAbsoluteFill
									? {
											position: 'absolute',
											inset: 0,
											width: '100%',
											height: '100%',
											overflow: 'hidden',
										}
									: undefined
							}
						>
							{fallbackSource.map((source, idx) => (
								<source
									key={idx}
									type={source.type}
									srcSet={source.srcset}
									sizes={effectiveSizes}
								/>
							))}
							{/* eslint-disable-next-line jsx-a11y/alt-text */}
							<img {...imgAttrs} />
						</picture>
						{afterImage}
					</div>
				) : (
					<>
						{beforeImage}
						<picture
							id={`multi_picture_${item.id}`}
							className={pictureClassName}
							data-id={item.id}
							style={
								pictureAbsoluteFill
									? {
											position: 'absolute',
											inset: 0,
											width: '100%',
											height: '100%',
											overflow: 'hidden',
										}
									: undefined
							}
						>
							{fallbackSource.map((source, idx) => (
								<source
									key={idx}
									type={source.type}
									srcSet={source.srcset}
									sizes={effectiveSizes}
								/>
							))}
							{/* eslint-disable-next-line jsx-a11y/alt-text */}
							<img {...imgAttrs} />
						</picture>
						{afterImage}
					</>
				))}
			{previewAdminToolbar ? (
				<div className="modula-item-preview-admin-mount">
					<div className="modula-item-preview-admin-mount__inner">
						{previewAdminToolbar}
					</div>
				</div>
			) : null}
			<div
				className="modula-item-overlay"
				style={{ position: 'absolute', inset: 0 }}
				aria-hidden="true"
			/>
			<div
				className="modula-item-content"
				style={{ position: 'absolute', inset: 0 }}
			/>
		</div>
	);
}
