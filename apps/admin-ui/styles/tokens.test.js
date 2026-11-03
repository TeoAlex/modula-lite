/**
 * The light and dark token sets (styles/_tokens.scss): dark redefines every
 * color token, and text pairs read at WCAG AA (4.5:1) in both themes. The
 * Sass is read as text; each set is the block under its selector.
 */
import { readFileSync } from 'fs';
import { join } from 'path';

const SOURCE = readFileSync(join(__dirname, '_tokens.scss'), 'utf8');
const DARK_SELECTOR = '.#{$root-class}.is-dark {';
const TOKEN = /--modula-admin-([\w-]+):\s*([^;]+);/g;
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * @param {string} block Sass source of one rule.
 * @return {Map<string, string>} Token name (without prefix) to value.
 */
function tokensOf(block) {
	return new Map(
		[...block.matchAll(TOKEN)].map((match) => [match[1], match[2].trim()])
	);
}

/**
 * @param {string} value
 * @return {boolean} Whether the value is or holds a color.
 */
function isColor(value) {
	return /#(?:[0-9a-f]{3}|[0-9a-f]{6})\b|rgba?\(/i.test(value);
}

/**
 * @param {string} hex `#rgb` or `#rrggbb`.
 * @return {number} WCAG relative luminance.
 */
function luminance(hex) {
	const digits = hex.slice(1);
	const full =
		3 === digits.length
			? [...digits].map((digit) => digit + digit).join('')
			: digits;
	const [r, g, b] = [0, 2, 4].map((start) => {
		const channel = parseInt(full.slice(start, start + 2), 16) / 255;
		return channel <= 0.03928
			? channel / 12.92
			: ((channel + 0.055) / 1.055) ** 2.4;
	});

	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * @param {string} first  Hex color.
 * @param {string} second Hex color.
 * @return {number} WCAG contrast ratio.
 */
function contrast(first, second) {
	const [light, dark] = [luminance(first), luminance(second)].sort(
		(a, b) => b - a
	);

	return (light + 0.05) / (dark + 0.05);
}

const darkStart = SOURCE.indexOf(DARK_SELECTOR);
const light = tokensOf(SOURCE.slice(0, darkStart));
const darkOverrides = tokensOf(SOURCE.slice(darkStart));
// Dark inherits every token it does not redefine (sizes, radii, type).
const dark = new Map([...light, ...darkOverrides]);

// [text token, background token] as the components draw them.
const TEXT_PAIRS = [
	['ink', 'surface'],
	['ink', 'surface-sunken'],
	['ink', 'surface-segment'],
	['ink', 'surface-hover'],
	['ink', 'surface-hover-strong'],
	['ink', 'surface-raised'],
	['ink-hover', 'surface'],
	['ink-secondary', 'surface'],
	['ink-secondary', 'surface-hover'],
	['ink-muted', 'surface'],
	['ink-muted', 'surface-sunken'],
	['ink-soft', 'surface'],
	['ink-segment', 'surface-segment'],
	['ink-inverse', 'ink'],
	['ink-inverse', 'surface-toast'],
	['ink-inverse', 'notification-dot'],
	['danger-fill-ink', 'danger-fill'],
	['danger', 'surface'],
	['danger', 'danger-surface'],
	['success', 'surface'],
	['success-ink', 'success-surface'],
	['warning', 'surface'],
	['warning-ink', 'warning-surface'],
	['connected', 'surface'],
	['plan-ink', 'plan-surface'],
	['code-ink', 'code-surface'],
	['code-gutter', 'code-surface'],
];

describe('admin-ui light and dark tokens', () => {
	it('sits under the root class', () => {
		expect(darkStart).toBeGreaterThan(0);
	});

	it('redefines every color token and nothing else', () => {
		const lightColors = [...light]
			.filter(([, value]) => isColor(value))
			.map(([name]) => name)
			.sort();

		expect([...darkOverrides.keys()].sort()).toEqual(lightColors);
	});

	it('keeps the canvas red with white text for the danger fill in both themes', () => {
		[light, dark].forEach((tokens) => {
			expect(tokens.get('danger-fill')).toBe('#a3261b');
			expect(tokens.get('danger-fill-ink')).toBe('#fff');
		});
	});

	it('has a popover shadow in both themes and the canvas pill text size', () => {
		expect(light.get('shadow-popover')).toBe(
			'0 12px 32px rgba(0, 0, 0, 0.12)'
		);
		expect(darkOverrides.get('shadow-popover')).toMatch(
			/^0 12px 32px rgba\(/
		);
		expect(light.get('text-pill')).toBe('11.5px');
	});

	describe.each([
		['light', light],
		['dark', dark],
	])('%s text contrast', (theme, tokens) => {
		it.each(TEXT_PAIRS)('%s on %s reaches 4.5:1', (text, background) => {
			const textColor = tokens.get(text);
			const backgroundColor = tokens.get(background);

			expect(textColor).toMatch(HEX_COLOR);
			expect(backgroundColor).toMatch(HEX_COLOR);
			expect(contrast(textColor, backgroundColor)).toBeGreaterThanOrEqual(
				4.5
			);
		});
	});
});

// jsdom does not apply Sass, so the component styles are read as text.
describe('admin-ui components use their dedicated tokens', () => {
	it.each([
		['toast/_toast.scss', 'danger-fill'],
		['toast/_toast.scss', 'danger-fill-ink'],
		['popover/_popover.scss', 'shadow-popover'],
		['range/_range.scss', 'surface-raised'],
		['locked-card/_locked-card.scss', 'text-pill'],
	])('%s uses --modula-admin-%s', (file, token) => {
		const styles = readFileSync(join(__dirname, '..', file), 'utf8');

		expect(styles).toContain(`var(--modula-admin-${token})`);
	});
});
