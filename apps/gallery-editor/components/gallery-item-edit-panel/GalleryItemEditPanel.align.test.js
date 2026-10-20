/**
 * Image sidebar does not expose Horizontal / Vertical align dropdowns.
 *
 * @package
 */

import fs from 'fs';
import path from 'path';

/** @param {string} file */
const readPanelFile = (file) =>
	fs.readFileSync(path.join(__dirname, file), 'utf8');

const IMAGE_PANEL_FILES = [
	'GalleryItemEditPanel.jsx',
	'ImageEditFileCard.jsx',
	'ImageEditTextCard.jsx',
	'ImageEditLinkCard.jsx',
	'ImageEditMoreSettings.jsx',
];

const panelSrc = IMAGE_PANEL_FILES.map(readPanelFile).join('\n');
const textCardSrc = readPanelFile('ImageEditTextCard.jsx');

describe('Image sidebar align selects', () => {
	it('does not offer Horizontal or Vertical align dropdowns', () => {
		expect(panelSrc).not.toMatch(/Horizontal align/);
		expect(panelSrc).not.toMatch(/Vertical align/);
		expect(panelSrc).not.toMatch(/\bhalign\b/);
		expect(panelSrc).not.toMatch(/\bvalign\b/);
	});

	it('does not title a section Focus point', () => {
		expect(panelSrc).not.toMatch(/Focus point/);
	});

	it('still offers Hide image from lightbox and Hide title', () => {
		expect(panelSrc).toMatch(/Hide image from lightbox/);
		expect(panelSrc).toMatch(/Hide title/);
	});

	it('uses the classic WYSIWYG for Caption, not a source-only textarea', () => {
		expect(textCardSrc).toMatch(
			/import WpClassicCaptionEditor from '\.\.\/field\/WpClassicCaptionEditor'/
		);
		expect(textCardSrc).toMatch(
			/<WpClassicCaptionEditor[\s\S]*editorInstanceKey=\{`\$\{storeIndex\}-\$\{attachmentId\}`\}/
		);
		expect(textCardSrc).toMatch(
			/name="description"[\s\S]*<WpClassicCaptionEditor/
		);
		expect(textCardSrc).toMatch(/enableCodeView/);
		expect(textCardSrc).not.toMatch(
			/name="description"[\s\S]*<Textarea[\s\S]*name="title"/
		);
		expect(textCardSrc).toMatch(/name="title"[\s\S]*<TextInput/);
	});
});
