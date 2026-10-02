const { test, expect } = require('./evidence.cjs');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const fixture = JSON.parse(
	fs.readFileSync(
		path.join(
			process.env.MODULA_E2E_RUN_DIR,
			process.env.MODULA_E2E_MODE,
			'abilities-storage-http.json'
		)
	)
);
async function expectReplacementPixels(img) {
	await expect
		.poll(() =>
			img.evaluate((image) => image.complete && image.naturalWidth > 0)
		)
		.toBe(true);
	const rgb = await img.evaluate((image) => {
		const canvas = document.createElement('canvas');
		canvas.width = 1;
		canvas.height = 1;
		const ctx = canvas.getContext('2d');
		ctx.drawImage(
			image,
			image.naturalWidth - 1,
			image.naturalHeight - 1,
			1,
			1,
			0,
			0,
			1,
			1
		);
		return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
	});
	// Independent known color of synthetic E2E image 1; image 2 is (80,80,150).
	[55, 65, 165].forEach((value, index) =>
		expect(Math.abs(rgb[index] - value)).toBeLessThanOrEqual(4)
	);
}
test('shared file replacement survives both editors, Media Library and anonymous rendering', async ({
	page,
	evidence,
}) => {
	for (const gallery of fixture.galleries) {
		await page.goto(gallery.editor_url);
		await expect(page.locator('main .modula-masonry-react')).toBeVisible();
		const rows = await page.evaluate(
			(id) =>
				window.wp.apiFetch({
					path: `/modula/v2/gallery/${id}/bootstrap?context=settings_editor`,
				}),
			gallery.id
		);
		expect(JSON.stringify(rows)).toContain('Preserved shared title');
		await expectReplacementPixels(
			page.locator('main .modula-masonry-react img').first()
		);
		await page.reload();
		await expect(page.locator('main .modula-masonry-react')).toBeVisible();
	}
	await page.goto(
		`http://localhost:10003/wp-admin/post.php?post=${fixture.id}&action=edit`
	);
	await expect(page.locator('#title')).toHaveValue('Preserved shared title');
	const visitor = await evidence.anonymous();
	try {
		const publicPage = await visitor.newPage();
		await publicPage.goto(fixture.page);
		for (const gallery of fixture.galleries) {
			const root = publicPage.locator(`#modula-${gallery.id}`);
			await root.scrollIntoViewIfNeeded();
			const img = root.locator('img').first();
			await expect(img).toBeVisible();
			await expectReplacementPixels(img);
			await expect
				.poll(() =>
					img.evaluate(
						(image) => image.complete && image.naturalWidth > 0
					)
				)
				.toBe(true);
		}
		const original = await publicPage.request.get(
			`http://localhost:10003/wp-json/wp/v2/media/${fixture.id}`
		);
		expect(original.status()).toBe(200);
		const media = await original.json();
		const bytes = await publicPage.request.get(media.source_url);
		expect(
			crypto
				.createHash('sha256')
				.update(await bytes.body())
				.digest('hex')
		).toBe(fixture.sha256);
		await evidence.capture(publicPage, 'replacement-two-galleries');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});
