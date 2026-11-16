const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { openItemEditor } = require('./item-editor.cjs');
const { saveEditor, saveState } = require('./editor-save.cjs');

/*
 * Beta gallery captions are the Media Library Caption (beta-caption-media-library
 * ticket 06, support #51578):
 * 1. a caption typed in the gallery editor is the Media Library Caption once the
 *    editor saves (not before), and a classic and a Beta album lightbox show it
 *    with the title;
 * 2. a gallery saved before the remap (caption only in the Description) still
 *    shows it, its editor offers Move to Caption, and after the move the albums
 *    show it too;
 * 3. the Beta album lightbox image alt has no caption markup.
 * The tests share the fixture's galleries and run in order. Albums need Pro.
 */
const fixture = JSON.parse(
	fs.readFileSync(
		path.join(
			process.env.MODULA_E2E_RUN_DIR,
			process.env.MODULA_E2E_MODE,
			'beta-caption-albums.json'
		)
	)
);
const isPro = process.env.MODULA_E2E_MODE === 'pro';
const EDITED_TEXT = `Edited caption ${process.env.MODULA_E2E_MODE}`;
const LEGACY_TEXT = `Legacy caption ${process.env.MODULA_E2E_MODE}`;
// As in album-lightbox-controls: the classic album's Fancybox has no
// `f-panzoom__content` on the slide image.
const SLIDE_IMAGE = '.fancybox__slide.is-selected img:not(.is-clone)';
// As in album-visitor: the Beta album's newer Fancybox renders the caption in
// the slide's `.f-caption`; the classic album's keeps `.fancybox__caption`.
const BETA_ALBUM_CAPTION = '.fancybox__slide.is-selected .f-caption';

test.describe.configure({ mode: 'serial' });

/**
 * @param {import('@playwright/test').Page} page An admin page with `wp.apiFetch`.
 * @param {number}                          id   Attachment ID.
 * @return {Promise<{ caption: string, description: string }>} Raw Media Library Caption and Description.
 */
async function mediaText(page, id) {
	const media = await page.evaluate(
		(attachmentId) =>
			window.wp.apiFetch({
				path: `/wp/v2/media/${attachmentId}?context=edit`,
			}),
		id
	);
	return { caption: media.caption.raw, description: media.description.raw };
}

/**
 * @param {string} html Caption HTML.
 * @return {string} Its text, with whitespace (and `&nbsp;`) collapsed to single spaces.
 */
function captionText(html) {
	return html
		.replace(/<[^>]+>/g, '')
		.replace(/&nbsp;/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {string}                          url Gallery editor URL.
 */
async function openGalleryEditor(page, url) {
	await page.goto(url);
	await expect(page.locator('main .modula-masonry-react')).toBeVisible();
}

/**
 * Waits until the item panel's caption editor has finished starting.
 *
 * TinyMCE starts asynchronously after the panel opens. Until it does, the
 * Visual/Code switch is ignored, and its `init` handler then resets the content
 * to the stored caption and blurs the editor on the next tick
 * (`preventInitFocus`), so keys typed earlier are lost. Pro's heavier page
 * makes that window long enough for Playwright to type into it.
 *
 * @param {import('@playwright/test').Page} page
 */
async function waitForCaptionEditorReady(page) {
	await page.waitForFunction(() => {
		const textarea = document.querySelector(
			'textarea[id^="modula-img-meta-caption-"]'
		);
		return Boolean(
			textarea && window.tinymce?.get(textarea.id)?.initialized
		);
	});
	// Let the post-init blur, queued with setTimeout( 0 ), run first.
	await page.evaluate(
		() => new Promise((resolve) => window.setTimeout(resolve, 0))
	);
}

/**
 * Opens a classic album member's lightbox.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          albumId
 * @param {number}                          galleryId Member gallery.
 * @return {Promise<import('@playwright/test').Locator>} The open lightbox.
 */
async function openClassicAlbumLightbox(page, albumId, galleryId) {
	await page
		.locator(`#jtg-album-${albumId}.modula-album`)
		.locator(`.gallery-link[data-gallery-id="${galleryId}"]`)
		.first()
		.click();
	const lightbox = page.locator('.modula-fancybox-container');
	await expect(lightbox.locator(SLIDE_IMAGE)).toBeVisible();
	return lightbox;
}

/**
 * Opens a Beta album member's lightbox (Album visitor frontend).
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          albumId
 * @param {number}                          index   Member position: 0 edited, 1 legacy.
 * @return {Promise<import('@playwright/test').Locator>} The open lightbox.
 */
async function openBetaAlbumLightbox(page, albumId, index) {
	await page
		.locator(`[data-modula-album-visitor] #modula-album-${albumId}`)
		.locator('a[data-modula-album-member]')
		.nth(index)
		.click();
	const lightbox = page.locator(
		`.modula-fancybox-container.modula-lightbox-album-${albumId}`
	);
	await expect(lightbox.locator(SLIDE_IMAGE)).toBeVisible();
	return lightbox;
}

/**
 * Checks that both albums' lightboxes show one member's title and caption.
 *
 * @param {Object} evidence    Evidence fixture.
 * @param {string} member      `edited` or `legacy`.
 * @param {string} expectedText Caption as text.
 */
async function expectAlbumLightboxText(evidence, member, expectedText) {
	const galleryId = fixture.galleries[member].id;
	const { title } = fixture.attachments[member];
	const visitor = await evidence.anonymous();
	try {
		const page = await visitor.newPage();
		await page.goto(fixture.pages.classicAlbum);
		let lightbox = await openClassicAlbumLightbox(
			page,
			fixture.albums.classic,
			galleryId
		);
		let caption = lightbox.locator('.fancybox__caption');
		await expect(caption).toContainText(title);
		await expect(caption).toContainText(expectedText);
		await evidence.capture(page, `beta-caption-classic-album-${member}`);
		await page.keyboard.press('Escape');
		await expect(lightbox).toHaveCount(0);

		await page.goto(fixture.pages.betaAlbum);
		lightbox = await openBetaAlbumLightbox(
			page,
			fixture.albums.beta,
			'edited' === member ? 0 : 1
		);
		caption = lightbox.locator(BETA_ALBUM_CAPTION);
		await expect(caption).toContainText(title);
		await expect(caption).toContainText(expectedText);
		await evidence.capture(page, `beta-caption-beta-album-${member}`);
	} finally {
		await evidence.closeVisitor(visitor);
	}
}

test('a caption typed in the gallery editor is the Media Library Caption, and both album lightboxes show it with the title', async ({
	page,
	evidence,
}) => {
	const { id } = fixture.attachments.edited;
	await openGalleryEditor(page, fixture.galleries.edited.editor);
	await openItemEditor(
		page,
		page
			.getByRole('button', { name: 'Select image to edit', exact: true })
			.first()
	);
	// Typed as HTML in the caption's Code tab, "Edited" in italics, and left
	// there: the edit reads the active tab (caption-code-tab-save 01).
	const wrap = page.locator(
		'.wp-editor-wrap[id^="wp-modula-img-meta-caption-"]'
	);
	await waitForCaptionEditorReady(page);
	await wrap.locator('.wp-switch-editor.switch-html').click();
	await expect(wrap).toHaveClass(/html-active/);
	const code = wrap.locator('textarea[id^="modula-img-meta-caption-"]');
	const before = await mediaText(page, id);
	let itemWrites = 0;
	page.on('request', (request) => {
		if (
			request.method() === 'POST' &&
			decodeURIComponent(request.url()).includes('/upload/')
		) {
			itemWrites++;
		}
	});
	await code.click();
	await code.press('ControlOrMeta+a');
	await code.press('Delete');
	await code.pressSequentially(
		`<em>Edited</em> caption ${process.env.MODULA_E2E_MODE}`
	);
	await expect(wrap).toHaveClass(/html-active/);

	// Item text waits for the editor save (explicit-save 05): past the former
	// 1000 ms autosave nothing was sent and the Media Library, which every
	// gallery and album reads, still has the old Caption.
	await expect(saveState(page)).toHaveAttribute(
		'data-save-status',
		'unsaved'
	);
	await page.waitForTimeout(1500);
	expect(itemWrites).toBe(0);
	expect(await mediaText(page, id)).toEqual(before);

	const saved = page.waitForResponse(
		(response) =>
			response.url().includes('save-merged-items') &&
			response.request().method() === 'POST'
	);
	await saveEditor(page);
	expect((await saved).ok()).toBe(true);
	const media = await mediaText(page, id);
	expect(captionText(media.caption)).toBe(EDITED_TEXT);
	expect(media.caption).toContain('<em>Edited</em>');
	expect(media.description).toBe('');
	if (!isPro) {
		return;
	}
	await expectAlbumLightboxText(evidence, 'edited', EDITED_TEXT);
});

test('a gallery saved before the remap still shows its caption, and Move to Caption hands it to the albums', async ({
	page,
	evidence,
}) => {
	const { id, description } = fixture.attachments.legacy;
	const visitor = await evidence.anonymous();
	try {
		// The Beta visitor's items carry the row copy while the Caption is empty
		// (markup escaped or JSON-encoded, depending on where the item is printed).
		const html = await (
			await visitor.request.get(fixture.pages.legacyGallery)
		).text();
		expect(html).toMatch(
			new RegExp(
				`Legacy(</strong>|&lt;/strong&gt;|\\\\u003C/strong\\\\u003E|<\\\\/strong>|\\\\u003c\\\\/strong\\\\u003e)\\s*caption ${process.env.MODULA_E2E_MODE}`,
				'i'
			)
		);
		const publicPage = await visitor.newPage();
		await publicPage.goto(fixture.pages.legacyGallery);
		await expect(
			publicPage
				.locator(`#modula-${fixture.galleries.legacy.id} .modula-item`)
				.first()
		).toBeVisible();
		await evidence.capture(publicPage, 'beta-caption-legacy-gallery');
	} finally {
		await evidence.closeVisitor(visitor);
	}

	await openGalleryEditor(page, fixture.galleries.legacy.editor);
	const notice = page.locator(
		'.modula-gallery-takeover__move-to-caption-notice'
	);
	await expect(notice).toContainText(
		'1 image keeps its caption in Description.'
	);
	await evidence.capture(page, 'beta-caption-move-notice');
	const moved = page.waitForResponse(
		(response) =>
			response.url().includes('move-to-caption') &&
			response.request().method() === 'POST'
	);
	await notice.getByRole('button', { name: 'Move to Caption' }).click();
	const response = await moved;
	expect(response.ok()).toBe(true);
	expect(await response.json()).toEqual({ moved: [id], skipped: [] });
	await expect(notice).toHaveCount(0);

	// Description is left as it was.
	expect(await mediaText(page, id)).toEqual({
		caption: description,
		description,
	});
	await page.reload();
	await expect(page.locator('main .modula-masonry-react')).toBeVisible();
	await expect(notice).toHaveCount(0);
	if (!isPro) {
		return;
	}
	await expectAlbumLightboxText(evidence, 'legacy', LEGACY_TEXT);
});

// Albums need Pro. (A skipped test still owes the evidence fixture a served asset.)
if (isPro) {
	test('the Beta album lightbox image alt is the plain alt text, empty without one', async ({
		evidence,
	}) => {
		const visitor = await evidence.anonymous();
		try {
			const page = await visitor.newPage();
			for (const [index, member] of ['edited', 'legacy'].entries()) {
				await page.goto(fixture.pages.betaAlbum);
				const lightbox = await openBetaAlbumLightbox(
					page,
					fixture.albums.beta,
					index
				);
				// Both images have a caption with markup and no alt text.
				await expect(
					lightbox.locator(BETA_ALBUM_CAPTION)
				).not.toBeEmpty();
				const alt = await lightbox
					.locator(SLIDE_IMAGE)
					.getAttribute('alt');
				expect(alt ?? '', `${member} slide alt`).toBe('');
			}
		} finally {
			await evidence.closeVisitor(visitor);
		}
	});
}
