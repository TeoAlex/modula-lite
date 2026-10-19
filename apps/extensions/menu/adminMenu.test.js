/*
 * The swap parses and moves wp-admin markup. A plain block comment: Jest
 * reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */
import { swapAdminMenuItem } from './adminMenu';

/**
 * The admin menu with the Modula item between two other items.
 *
 * @param {string} modulaClass Class of the Modula item.
 * @param {string} submenu     Modula's submenu items.
 * @return {string} Markup.
 */
function adminMenu(modulaClass, submenu) {
	return `<ul id="adminmenu">
		<li id="menu-posts">Posts</li>
		<li id="menu-posts-modula-gallery" class="${modulaClass}">
			<a href="edit.php?post_type=modula-gallery">Modula</a>
			<ul class="wp-submenu">${submenu}</ul>
		</li>
		<li id="menu-plugins">Plugins</li>
	</ul>`;
}

/**
 * Submenu entries' texts, in order.
 *
 * @param {Element} item
 * @return {string[]} Texts.
 */
function submenuTexts(item) {
	return [...item.querySelectorAll('.wp-submenu li')].map((li) =>
		li.textContent.trim()
	);
}

describe('swapAdminMenuItem', () => {
	beforeEach(() => {
		document.body.innerHTML = adminMenu(
			'wp-has-current-submenu',
			'<li>Galleries</li><li>Gallery presets (legacy)</li><li class="current">Extensions</li>'
		);
	});

	test('takes the Modula item from the page as WordPress renders it now', () => {
		const live = document.getElementById('menu-posts-modula-gallery');
		const page = `<html><body>${adminMenu(
			'wp-has-current-submenu wp-menu-open',
			'<li>Galerii</li><li>Albume</li><li>Presetări</li><li class="current">Extensii</li>'
		)}<div id="wpbody">Extensions page</div></body></html>`;

		expect(swapAdminMenuItem(document, page)).toBe(true);

		const items = document.querySelectorAll('#menu-posts-modula-gallery');
		expect(items).toHaveLength(1);
		expect(items[0]).toBe(live);
		expect(live.className).toBe('wp-has-current-submenu wp-menu-open');
		expect(submenuTexts(live)).toEqual([
			'Galerii',
			'Albume',
			'Presetări',
			'Extensii',
		]);
	});

	test('leaves the other menu items alone', () => {
		const posts = document.getElementById('menu-posts');

		swapAdminMenuItem(document, adminMenu('', '<li>Galleries</li>'));

		expect(document.getElementById('menu-posts')).toBe(posts);
		expect(document.getElementById('menu-plugins').textContent).toBe(
			'Plugins'
		);
	});

	test('keeps the current menu when the page has no Modula item', () => {
		expect(
			swapAdminMenuItem(document, '<html><body>Error</body></html>')
		).toBe(false);
		expect(
			submenuTexts(document.getElementById('menu-posts-modula-gallery'))
		).toEqual(['Galleries', 'Gallery presets (legacy)', 'Extensions']);
	});
});
