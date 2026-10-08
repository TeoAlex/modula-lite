/**
 * Image sidebar does not expose Horizontal / Vertical align dropdowns.
 *
 * @package
 */

import fs from 'fs';
import path from 'path';

const panelSrc = fs.readFileSync(
	path.join(__dirname, 'GalleryItemEditPanel.jsx'),
	'utf8'
);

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
		expect(panelSrc).toMatch(
			/import WpClassicCaptionEditor from '\.\.\/field\/WpClassicCaptionEditor'/
		);
		expect(panelSrc).toMatch(
			/<WpClassicCaptionEditor[\s\S]*editorInstanceKey=\{`\$\{storeIndex\}-\$\{attachmentId\}`\}/
		);
		expect(panelSrc).toMatch(
			/name="description"[\s\S]*<WpClassicCaptionEditor/
		);
		expect(panelSrc).toMatch(/enableCodeView/);
		expect(panelSrc).not.toMatch(
			/name="description"[\s\S]*<Textarea[\s\S]*name="title"/
		);
		expect(panelSrc).toMatch(/name="title"[\s\S]*<TextInput/);
	});
});
