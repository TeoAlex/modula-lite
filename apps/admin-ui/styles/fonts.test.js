/**
 * The Figtree faces (styles/_fonts.scss) share one vertical metric override,
 * which keeps the font's line box height and centres it between the
 * lowercase and capital middles, so flex-centred icons line up with labels.
 * The Sass is read as text.
 */
import { readFileSync } from 'fs';
import { join } from 'path';

const SOURCE = readFileSync(join(__dirname, '_fonts.scss'), 'utf8');

// Figtree's own metrics, in % of the em (hhea and OS/2 typo agree).
const FIGTREE = { ascent: 95, descent: 25, capHeight: 70, xHeight: 50 };

/**
 * @param {string} name Sass variable name without `$`.
 * @return {number} Its percentage value.
 */
function percentVariable(name) {
	const match = SOURCE.match(new RegExp(`\\$${name}:\\s*([\\d.]+)%;`));

	return match ? Number(match[1]) : NaN;
}

const faces = SOURCE.match(/@font-face\s*\{[^}]*\}/g) ?? [];
const ascent = percentVariable('figtree-ascent');
const descent = percentVariable('figtree-descent');

describe('Figtree metric overrides', () => {
	it('applies the same overrides to every face', () => {
		expect(faces.length).toBeGreaterThan(1);
		faces.forEach((face) => {
			expect(face).toContain('@include figtree-metrics;');
		});
		expect(SOURCE).toMatch(
			/@mixin figtree-metrics \{\s*ascent-override: \$figtree-ascent;\s*descent-override: \$figtree-descent;\s*line-gap-override: 0%;\s*\}/
		);
	});

	it('keeps the font’s line box height', () => {
		expect(ascent + descent).toBe(FIGTREE.ascent + FIGTREE.descent);
	});

	it('centres the line box halfway between the x-height and cap-height middles', () => {
		const middle = (ascent - descent) / 2;

		expect(middle).toBe((FIGTREE.xHeight / 2 + FIGTREE.capHeight / 2) / 2);
	});
});
