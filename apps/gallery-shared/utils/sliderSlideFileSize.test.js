import {
	getSliderSlideFileSize,
	readSliderSlideFullSize,
	resolveSliderSlideFileBox,
} from './sliderSlideFileSize';

const catalog = {
	thumbnail: { width: 150, height: 150, crop: true },
	medium: { width: '300', height: '300', crop: false },
	medium_large: { width: 768, height: 0, crop: false },
	large: { width: 1024, height: 1024, crop: false },
};

const landscape = { width: 1600, height: 900 };

function fileSize(slider, original = landscape) {
	return getSliderSlideFileSize(
		resolveSliderSlideFileBox(slider, catalog),
		original
	);
}

describe('slider slide file size', () => {
	it('grows with the chosen named size', () => {
		expect(fileSize({ imageSize: 'thumbnail' })).toEqual({
			width: 150,
			height: 150,
		});
		expect(fileSize({ imageSize: 'medium' })).toEqual({
			width: 300,
			height: 169,
		});
		expect(fileSize({ imageSize: 'medium_large' })).toEqual({
			width: 768,
			height: 432,
		});
		expect(fileSize({ imageSize: 'large' })).toEqual({
			width: 1024,
			height: 576,
		});
		expect(fileSize({ imageSize: 'full' })).toEqual(landscape);
	});

	it('serves Large for the default and empty slugs', () => {
		expect(fileSize({ imageSize: 'default' })).toEqual({
			width: 1024,
			height: 576,
		});
		expect(fileSize({})).toEqual({ width: 1024, height: 576 });
	});

	it('never upscales past the original', () => {
		const small = { width: 800, height: 450 };
		expect(fileSize({ imageSize: 'large' }, small)).toEqual(small);
		expect(
			fileSize({ imageSize: 'thumbnail' }, { width: 120, height: 400 })
		).toEqual({ width: 120, height: 150 });
		expect(
			fileSize(
				{
					imageSize: 'custom',
					imageDimensions: { width: 1200, height: 600 },
				},
				small
			)
		).toEqual(small);
	});

	it('keeps the custom box longer side and the image ratio', () => {
		expect(
			fileSize({
				imageSize: 'custom',
				imageDimensions: { width: 640, height: 480 },
			})
		).toEqual({ width: 640, height: 360 });
		expect(
			fileSize({
				imageSize: 'custom',
				imageDimensions: { width: 300, height: 450 },
			})
		).toEqual({ width: 800, height: 450 });
	});

	it('resolves the served size to itself, so canvas and visitor agree', () => {
		const sliders = [
			{ imageSize: 'thumbnail' },
			{ imageSize: 'medium' },
			{ imageSize: 'large' },
			{
				imageSize: 'custom',
				imageDimensions: { width: 640, height: 480 },
			},
		];
		sliders.forEach((slider) => {
			const served = fileSize(slider);
			expect(fileSize(slider, served)).toEqual(served);
		});
	});

	it('falls back to the item size for an unknown size or invalid custom box', () => {
		expect(fileSize({ imageSize: 'gone' })).toEqual(landscape);
		expect(
			fileSize({ imageSize: 'custom', imageDimensions: { width: 0 } })
		).toEqual(landscape);
	});

	it('reads only a complete Full size', () => {
		expect(readSliderSlideFullSize({ width: '1600', height: 900 })).toEqual(
			landscape
		);
		expect(readSliderSlideFullSize({ width: 1600 })).toBeNull();
		expect(readSliderSlideFullSize(undefined)).toBeNull();
	});

	it('has no size without the item dimensions', () => {
		expect(
			getSliderSlideFileSize(
				resolveSliderSlideFileBox({ imageSize: 'large' }, catalog),
				{ width: undefined, height: 300 }
			)
		).toBeNull();
	});
});
