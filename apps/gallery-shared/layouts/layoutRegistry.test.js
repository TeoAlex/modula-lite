/**
 * Seam: layout registry — lazy and eager keys stay in lockstep.
 *
 * @package
 */

jest.mock('./BaseLayout', () => {
	const BaseLayout = function BaseLayout() {
		return null;
	};
	return { __esModule: true, default: BaseLayout };
});
jest.mock('./CreativeGalleryLayout', () => {
	const C = function CreativeGalleryLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./JustifiedGridLayout', () => {
	const C = function JustifiedGridLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./CustomGridLayout', () => {
	const C = function CustomGridLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./CustomGridEditorLayout', () => ({
	__esModule: true,
	default: () => null,
}));
jest.mock('./FreeformLayout', () => ({
	__esModule: true,
	default: () => null,
}));
jest.mock('./MasonryLayout', () => {
	const C = function MasonryLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./SliderLayout', () => {
	const C = function SliderLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./StoryLayout', () => {
	const C = function StoryLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./FitGridLayout', () => {
	const C = function FitGridLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./UniformGridLayout', () => {
	const C = function UniformGridLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./VideoLayout', () => {
	const C = function VideoLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./BnbLayout', () => {
	const C = function BnbLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./BentoLayout', () => {
	const C = function BentoLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./ParallaxMasonryLayout', () => {
	const C = function ParallaxMasonryLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./PolaroidGalleryLayout', () => {
	const C = function PolaroidGalleryLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./ShowcaseLayout', () => {
	const C = function ShowcaseLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});
jest.mock('./template/TemplateLayout', () => {
	const C = function TemplateLayout() {
		return null;
	};
	return { __esModule: true, default: C };
});

import BaseLayout from './BaseLayout';
import TemplateLayout from './template/TemplateLayout';
import BentoLayout from './BentoLayout';
import {
	GALLERY_LAYOUT_TYPES,
	getLayoutLoader,
	listLazyLayoutTypes,
} from './index';
import { getEagerLayout, listEagerLayoutTypes } from './eagerLayouts';

describe('layout registry', () => {
	it('lazy and eager expose the same keys as GALLERY_LAYOUT_TYPES', () => {
		const expected = [...GALLERY_LAYOUT_TYPES].sort();
		expect(listLazyLayoutTypes()).toEqual(expected);
		expect(listEagerLayoutTypes()).toEqual(expected);
		expect(expected).toContain('template');
		expect(expected).toContain('bento');
	});

	it('eager template is TemplateLayout, not BaseLayout', () => {
		expect(getEagerLayout('template')).toBe(TemplateLayout);
		expect(getEagerLayout('template')).not.toBe(BaseLayout);
	});

	it('bento resolves to BentoLayout, eager and lazy', async () => {
		expect(getEagerLayout('bento')).toBe(BentoLayout);
		const mod = await getLayoutLoader('bento')();
		expect(mod.default).toBe(BentoLayout);
	});

	it('unknown type falls back to BaseLayout for eager and lazy', async () => {
		expect(getEagerLayout('not-a-layout')).toBe(BaseLayout);
		const unknownA = getLayoutLoader('not-a-layout');
		const unknownB = getLayoutLoader('also-missing');
		const known = getLayoutLoader('template');
		expect(unknownA).toBe(unknownB);
		expect(known).not.toBe(unknownA);
		const mod = await unknownA();
		expect(mod.default).toBe(BaseLayout);
	});
});
