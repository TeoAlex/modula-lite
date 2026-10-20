/**
 * Controls that put an icon beside a single-line label include the
 * `control-label` mixin (styles/_mixins.scss), so Chrome's floored leading
 * does not lift the label above the icon. jsdom has no layout, so the Sass
 * is read as text.
 */
import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * @param {string} file     Sass file under apps/admin-ui.
 * @param {string} selector Rule selector, or `@mixin name` for a mixin.
 * @return {string} The rule's declarations up to its first nested block.
 */
function ruleHead(file, selector) {
	const source = readFileSync(join(__dirname, '..', file), 'utf8');
	const start = source.indexOf(`${selector} {`);

	if (-1 === start) {
		return '';
	}

	const body = source.slice(start + selector.length + 2);

	return body.slice(0, body.search(/[{}]/));
}

describe('control-label on icon and label controls', () => {
	it.each([
		['button/_button.scss', '.modula-admin-button'],
		['styles/_mixins.scss', '@mixin segment-option'],
		['menu/_menu.scss', '.modula-admin-menu__item'],
		['locked-card/_locked-card.scss', '.modula-admin-plan-badge'],
		['disclosure/_accordion.scss', '.modula-admin-accordion__toggle'],
		['disclosure/_disclosure.scss', '.modula-admin-disclosure__toggle'],
		['chip/_chip.scss', '.modula-admin-chip'],
		['toast/_toast.scss', '.modula-admin-toast'],
		['toast/_toast.scss', '.modula-admin-toast__action'],
	])('%s %s includes it and sets no line-height', (file, selector) => {
		const head = ruleHead(file, selector);

		expect(head).toMatch(/@include (mixins\.)?control-label;/);
		expect(head).not.toMatch(/line-height:/);
	});
});
