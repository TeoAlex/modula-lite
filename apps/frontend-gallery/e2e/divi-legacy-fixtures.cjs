/* Divi page fixtures (fixtures/divi-legacy/) hold a placeholder where the page's gallery ID goes. */

const GALLERY_PLACEHOLDER = '__MODULA_GALLERY_ID__';
// Meta that names the page it was saved on (its ID, its title); Divi rewrites it on the next save.
const PAGE_META = ['_et_pb_ab_current_shortcode', '_et_pb_post_settings_title'];

/**
 * Replace a whole number, never a part of a longer one. Divi's block attributes escape a quote
 * as backslash-u0022, so the digits of such an escape right before the number do not join it.
 *
 * @param {string} text        Text to change.
 * @param {number} galleryId   Gallery ID to find.
 * @param {string} replacement Text to put in its place.
 * @return {string} Changed text.
 */
function replaceId(text, galleryId, replacement) {
	return text.replace(
		new RegExp(
			`(?:(?<=\\\\u[0-9a-fA-F]{4})|(?<!\\d))${galleryId}(?!\\d)`,
			'g'
		),
		replacement
	);
}

/**
 * A captured page as a fixture: its gallery ID becomes the placeholder.
 *
 * @param {{content: string, meta: Object<string, string>}} captured  Stored page.
 * @param {number}                                          galleryId Gallery the page showed.
 * @return {{content: string, meta: Object<string, string>}} Fixture.
 */
function fixtureFromCapture(captured, galleryId) {
	const content = replaceId(captured.content, galleryId, GALLERY_PLACEHOLDER);
	if (content === captured.content) {
		throw new Error(
			`The captured content does not contain gallery ${galleryId}.`
		);
	}
	const meta = Object.fromEntries(
		Object.entries(captured.meta).filter(
			([key]) => !PAGE_META.includes(key)
		)
	);
	return {
		content,
		meta: mapValues(meta, (value) =>
			replaceId(value, galleryId, GALLERY_PLACEHOLDER)
		),
	};
}

/**
 * The page a fixture describes, showing the given gallery.
 *
 * @param {{content: string, meta: Object<string, string>}} fixture   Fixture with the placeholder.
 * @param {number}                                          galleryId Gallery to show.
 * @return {{content: string, meta: Object<string, string>}} Page content and meta to store.
 */
function pageFromFixture(fixture, galleryId) {
	if (!fixture.content.includes(GALLERY_PLACEHOLDER)) {
		throw new Error(
			`The fixture content has no ${GALLERY_PLACEHOLDER} placeholder.`
		);
	}
	const fill = (text) => text.replaceAll(GALLERY_PLACEHOLDER, galleryId);
	return {
		content: fill(fixture.content),
		meta: mapValues(fixture.meta, fill),
	};
}

/**
 * A native Divi 5 page showing the given galleries, made from a fixture Divi 5 saved with the
 * wrapped Divi 4 module: the wrapper becomes one `modula/divi-gallery` per gallery, in order, in
 * the same column, and the Divi 4 copy of the page that Divi keeps for its rollback is left out.
 * With no gallery the column stays empty: a Divi page without Modula content.
 *
 * @param {{content: string, meta: Object<string, string>}} fixture    Wrapped fixture (compat-saved, migrated).
 * @param {...number}                                       galleryIds Galleries to show; none for an empty column.
 * @return {{content: string, meta: Object<string, string>}} Page content and meta to store.
 */
function nativePageFromFixture(fixture, ...galleryIds) {
	const wrapped =
		/<!-- wp:divi\/shortcode-module \{[^}]*"shortcodeName":"modula_gallery"[\s\S]*?<!-- \/wp:divi\/shortcode-module -->/;
	if (!wrapped.test(fixture.content)) {
		throw new Error(
			'The fixture content has no wrapped modula_gallery module.'
		);
	}
	const page = pageFromFixture(fixture, galleryIds[0]);
	const modules = galleryIds.map((galleryId) => {
		const attrs = {
			gallery: {
				innerContent: { desktop: { value: String(galleryId) } },
			},
		};
		return `<!-- wp:modula/divi-gallery ${JSON.stringify(attrs)} /-->`;
	});
	return {
		content: page.content.replace(wrapped, modules.join('')),
		meta: Object.fromEntries(
			Object.entries(page.meta).filter(
				([key]) => '_et_pb_divi_4_content' !== key
			)
		),
	};
}

/**
 * @param {Object<string, string>}   object Meta values by key.
 * @param {function(string): string} change Change for each value.
 * @return {Object<string, string>} Changed copy.
 */
function mapValues(object, change) {
	return Object.fromEntries(
		Object.entries(object).map(([key, value]) => [key, change(value)])
	);
}

module.exports = { fixtureFromCapture, nativePageFromFixture, pageFromFixture };
