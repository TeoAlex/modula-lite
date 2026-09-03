/**
 * Wrap upload.php `.wrap` with a sidebar + content layout.
 *
 * @param {Document} doc Document.
 * @return {HTMLElement|null} Sidebar mount node.
 */
export function mountMediaLibraryLayout(doc = document) {
	const existing = doc.getElementById('wpchill-folders-sidebar-root');
	if (existing) {
		return existing;
	}

	const wrap = doc.querySelector('#wpbody-content > .wrap');
	if (!wrap || !wrap.parentNode) {
		return null;
	}

	const layout = doc.createElement('div');
	layout.className = 'wpchill-folders-media-layout';

	const sidebar = doc.createElement('aside');
	sidebar.id = 'wpchill-folders-sidebar-root';
	sidebar.className = 'wpchill-folders-sidebar';

	const content = doc.createElement('div');
	content.className = 'wpchill-folders-media-content';

	wrap.parentNode.insertBefore(layout, wrap);
	layout.appendChild(sidebar);
	layout.appendChild(content);
	content.appendChild(wrap);

	return sidebar;
}
