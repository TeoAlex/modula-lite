const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

// Desktop, tablet and phone; the phone also checks DPR 2.
const viewports = [
	{ width: 1280, deviceScaleFactor: 1 },
	{ width: 800, deviceScaleFactor: 1 },
	{ width: 390, deviceScaleFactor: 2 },
];

// Allow a modest under-fetch; the bug served about a quarter of the width.
const minimumCoverage = 0.75;

// Ticket acceptance: a single image at 1280px, DPR 1, loads about 1280w.
const singleImageDesktopWidth = 1280;
const singleImageDesktopCandidate = 1200;

/**
 * The browser's first-load candidate per eager image, read before any resize.
 *
 * @param {import('@playwright/test').Locator} root Classic gallery root.
 * @return {Promise<Object[]>} Candidate width, rendered width and sizes.
 */
async function selectedCandidates(root) {
	return root.locator('img.pic').evaluateAll((images) =>
		images.map((img) => {
			const tile = img.closest('.modula-item').getBoundingClientRect();
			const candidates = img.srcset
				.split(',')
				.map((entry) => entry.trim().split(/\s+/))
				.filter(([, descriptor]) => /^\d+w$/.test(descriptor || ''))
				.map(([url, descriptor]) => ({
					href: new URL(url, document.baseURI).href,
					width: parseInt(descriptor, 10),
				}));
			const selected = candidates.find(
				(candidate) => candidate.href === img.currentSrc
			);
			return {
				currentSrc: img.currentSrc,
				sizes: img.sizes,
				loading: img.loading,
				candidate: selected ? selected.width : 0,
				largest: Math.max(0, ...candidates.map((c) => c.width)),
				tile: tile.width,
				// Classic tiles cover-crop the photo. Derive the placed width from
				// the tile and the photo aspect: the img box itself keeps its
				// natural size until the classic script has placed it.
				rendered: Math.max(
					tile.width,
					(tile.height * img.naturalWidth) / img.naturalHeight
				),
			};
		})
	);
}

/**
 * Open the gallery page in a fresh visitor context and read its candidates.
 *
 * @param {Object} evidence Evidence fixture.
 * @param {string} name     Catalog gallery/page name.
 * @param {number} count    Images in the gallery.
 * @param {Object} viewport Width and device scale factor.
 * @return {Promise<Object[]>} Selected candidates per image.
 */
async function firstLoadCandidates(evidence, name, count, viewport) {
	const visitor = await evidence.anonymous(
		{ width: viewport.width, height: 1000 },
		{ deviceScaleFactor: viewport.deviceScaleFactor }
	);
	try {
		const page = await visitor.newPage();
		await page.goto(catalog.pages[name]);
		const root = page.locator(`#jtg-${catalog.galleries[name].id}`);
		await expect(root.locator('.modula-item.tiled')).toHaveCount(count);
		await expect
			.poll(() =>
				root
					.locator('img.pic')
					.evaluateAll((images) =>
						images.every(
							(img) => img.complete && img.naturalWidth > 0
						)
					)
			)
			.toBe(true);
		return await selectedCandidates(root);
	} finally {
		await evidence.closeVisitor(visitor);
	}
}

for (const [name, count, label] of [
	['classicCreativeSingle', 1, 'one image'],
	['classicCreative', 6, 'six images'],
]) {
	test(`eager Creative Gallery (${label}) first load picks a candidate that fits the tile`, async ({
		evidence,
	}, testInfo) => {
		for (const viewport of viewports) {
			const images = await firstLoadCandidates(
				evidence,
				name,
				count,
				viewport
			);
			await testInfo.attach(
				`${name}-${viewport.width}x${viewport.deviceScaleFactor}`,
				{
					body: JSON.stringify(images, null, 2),
					contentType: 'application/json',
				}
			);
			expect(images).toHaveLength(count);
			expect(images[0].sizes).not.toMatch(/^auto\b/);
			for (const image of images) {
				// Modula's lazy output is a bare `auto`. WordPress core may still
				// lazy-load later content images and prefix `auto, `; the browser
				// then measures the img box and ignores Modula's estimate.
				expect(image.sizes).not.toBe('auto');
				if (image.sizes.startsWith('auto,')) {
					continue;
				}
				expect(image.candidate).toBeGreaterThanOrEqual(
					Math.min(
						image.largest,
						image.tile *
							viewport.deviceScaleFactor *
							minimumCoverage
					)
				);
			}
			if (count === 1 && viewport.width === singleImageDesktopWidth) {
				expect(images[0].candidate).toBeGreaterThanOrEqual(
					Math.min(images[0].largest, singleImageDesktopCandidate)
				);
			}
		}
	});
}

// Custom-grid tiles cover-crop their photo, so a tall tile renders the image
// wider than the tile; the candidate must fit the rendered image, not the tile.
test('eager custom grid first load picks a candidate that fits the cropped image', async ({
	evidence,
}, testInfo) => {
	const count = 6;
	for (const viewport of viewports) {
		const images = await firstLoadCandidates(
			evidence,
			'classicCustomGrid',
			count,
			viewport
		);
		await testInfo.attach(
			`classicCustomGrid-${viewport.width}x${viewport.deviceScaleFactor}`,
			{
				body: JSON.stringify(images, null, 2),
				contentType: 'application/json',
			}
		);
		expect(images).toHaveLength(count);
		// The 3×5 tile is the customer's blurry case: its photo overflows the tile.
		expect(images[0].rendered).toBeGreaterThan(images[0].tile * 1.5);
		for (const image of images) {
			expect(image.sizes).not.toBe('auto');
			if (image.sizes.startsWith('auto,')) {
				continue;
			}
			expect(image.candidate).toBeGreaterThanOrEqual(
				Math.min(
					image.largest,
					image.rendered *
						viewport.deviceScaleFactor *
						minimumCoverage
				)
			);
		}
	}
});
