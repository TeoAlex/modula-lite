/**
 * Hover Effect Builder Preview: rest vs hover like the visitor tile, caption HTML.
 *
 * @package
 */

import fs from 'fs';
import path from 'path';

const cardSrc = fs.readFileSync(
	path.join(__dirname, 'HoverEffectBuilderCard.jsx'),
	'utf8'
);
const chipsSrc = fs.readFileSync(
	path.join(__dirname, 'HoverBuilderSlotChips.jsx'),
	'utf8'
);
const scssSrc = fs.readFileSync(
	path.join(
		__dirname,
		'../../styles/takeover/preview/_hover-effect-builder.scss'
	),
	'utf8'
);

describe('Hover Effect Builder Preview caption parity', () => {
	it('does not permanently force-hover the Preview tab sample tile', () => {
		expect(cardSrc).not.toMatch(/forceHover:\s*previewMode/);
	});

	it('feeds the caption slot visitor HTML, not tag-stripped chip text', () => {
		expect(cardSrc).toMatch(
			/chipCaptionPreviewHtml\(\s*previewItemDescription\s*\)/
		);
		expect(cardSrc).not.toMatch(
			/chipPlainPreviewText\(\s*previewItemDescription\s*\)/
		);
	});

	it('renders the caption slot as HTML, not flattened text children', () => {
		expect(chipsSrc).toMatch(
			/dangerouslySetInnerHTML=\{\{\s*__html:\s*captionHtml/
		);
	});

	it('still shows title, caption, and social slots in Build mode', () => {
		expect(scssSrc).toMatch(
			/\.modula-hover-builder-card-shell\.is-build-mode[\s\S]*opacity:\s*1\s*!important/
		);
	});
});
