/**
 * Synchronous layout components for takeover live preview (avoids Suspense flash on type change).
 *
 * @package
 */

import CreativeGalleryLayout from 'gallery-shared/layouts/CreativeGalleryLayout';
import JustifiedGridLayout from 'gallery-shared/layouts/JustifiedGridLayout';
import CustomGridLayout from 'gallery-shared/layouts/CustomGridLayout';
import MasonryLayout from 'gallery-shared/layouts/MasonryLayout';
import SliderLayout from 'gallery-shared/layouts/SliderLayout';
import StoryLayout from 'gallery-shared/layouts/StoryLayout';
import FitGridLayout from 'gallery-shared/layouts/FitGridLayout';
import UniformGridLayout from 'gallery-shared/layouts/UniformGridLayout';
import VideoLayout from 'gallery-shared/layouts/VideoLayout';
import BnbLayout from 'gallery-shared/layouts/BnbLayout';
import ParallaxMasonryLayout from 'gallery-shared/layouts/ParallaxMasonryLayout';
import PolaroidGalleryLayout from 'gallery-shared/layouts/PolaroidGalleryLayout';
import ShowcaseLayout from 'gallery-shared/layouts/ShowcaseLayout';
import BaseLayout from 'gallery-shared/layouts/BaseLayout';

/** @type {Record<string, import('react').ComponentType>} */
export const PREVIEW_EAGER_GALLERY_LAYOUTS = {
	'creative-gallery': CreativeGalleryLayout,
	'justified-grid': JustifiedGridLayout,
	'custom-grid': CustomGridLayout,
	grid: MasonryLayout,
	slider: SliderLayout,
	story: StoryLayout,
	'uniform-grid': UniformGridLayout,
	'fit-grid': FitGridLayout,
	video: VideoLayout,
	bnb: BnbLayout,
	'parallax-masonry': ParallaxMasonryLayout,
	polaroid: PolaroidGalleryLayout,
	showcase: ShowcaseLayout,
};

export function getPreviewEagerGalleryLayout(type) {
	return PREVIEW_EAGER_GALLERY_LAYOUTS[type] ?? BaseLayout;
}
