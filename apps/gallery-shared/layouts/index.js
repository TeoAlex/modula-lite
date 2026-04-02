/**
 * Modula Gallery - Layout component map (config.type → component)
 *
 * @package
 */

import BaseLayout from './BaseLayout';
import CreativeGalleryLayout from './CreativeGalleryLayout';
import MasonryLayout from './MasonryLayout';
import GridLayout from './GridLayout';
import CustomGridLayout from './CustomGridLayout';
import SliderLayout from './SliderLayout';
import VideoLayout from './VideoLayout';
import BnbLayout from './BnbLayout';
import JustifiedGridLayout from './JustifiedGridLayout';
import ParallaxMasonryLayout from './ParallaxMasonryLayout';
import StoryLayout from './StoryLayout';
import UniformGridLayout from './UniformGridLayout';

const LAYOUT_MAP = {
	'creative-gallery': CreativeGalleryLayout,
	'justified-grid': JustifiedGridLayout,
	'custom-grid': CustomGridLayout,
	grid: MasonryLayout,
	slider: SliderLayout,
	story: StoryLayout,
	'uniform-grid': UniformGridLayout,
	video: VideoLayout,
	bnb: BnbLayout,
	'parallax-masonry': ParallaxMasonryLayout,
};

export function getLayoutComponent(type) {
	return LAYOUT_MAP[type] || BaseLayout;
}

export default BaseLayout;
export {
	CreativeGalleryLayout,
	MasonryLayout,
	GridLayout,
	CustomGridLayout,
	SliderLayout,
	VideoLayout,
	BnbLayout,
	ParallaxMasonryLayout,
	StoryLayout,
	UniformGridLayout,
};
