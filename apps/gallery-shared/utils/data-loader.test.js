/** @jest-environment jsdom */
import { loadGalleryData, resolveGalleryDataFromDom } from './data-loader';

function inlineGallery(data) {
	document.body.innerHTML =
		'<div id="modula-42"></div><script type="application/json" data-modula-gallery-id="modula-42"></script>';
	document.querySelector('script').textContent = JSON.stringify(data);
	return document.querySelector('div');
}

describe('inline visitor gallery delivery', () => {
	it('restores common presentation while preserving individual media and overrides', () => {
		const element = inlineGallery({
			itemDefaults: {
				itemClasses: ['modula-item'],
				itemAttributes: { style: '--modula-hover-slot-title-x:20%;' },
				linkAttributes: { role: 'button' },
			},
			items: [
				{
					id: 1,
					src: 'crop.jpg',
					itemAttributes: { 'data-width': '2' },
					linkAttributes: { 'data-image-id': '1' },
				},
				{
					id: 2,
					itemClasses: ['modula-item', 'video'],
					itemAttributes: {
						style: '--modula-hover-slot-title-x:70%;',
					},
					videoUrl: 'video.mp4',
					linkAttributes: { role: 'link' },
				},
			],
		});
		const result = resolveGalleryDataFromDom(element);
		expect(result.status).toBe('ok');
		expect(result.data.items).toEqual([
			{
				id: 1,
				src: 'crop.jpg',
				itemClasses: ['modula-item'],
				itemAttributes: {
					style: '--modula-hover-slot-title-x:20%;',
					'data-width': '2',
				},
				linkAttributes: { role: 'button', 'data-image-id': '1' },
			},
			{
				id: 2,
				itemClasses: ['modula-item', 'video'],
				itemAttributes: { style: '--modula-hover-slot-title-x:70%;' },
				videoUrl: 'video.mp4',
				linkAttributes: { role: 'link' },
			},
		]);
		expect(loadGalleryData(element)).toEqual(result.data);
		expect(result.data).not.toHaveProperty('itemDefaults');
	});
	it('accepts the complete item shape in existing cached Beta pages', () => {
		const data = {
			settings: { general: { type: 'grid' } },
			items: [
				{
					id: 1,
					itemAttributes: { style: 'color:red;' },
					src: 'original.jpg',
				},
			],
		};
		expect(loadGalleryData(inlineGallery(data))).toEqual(data);
	});
});
