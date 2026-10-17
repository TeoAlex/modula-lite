/**
 * Every config field kind Lite and Pro send is drawn: by a FieldRow row in
 * any card, or by the card with its own flow. Jest here cannot import the
 * JSX modules, so the maps are read from their source.
 */
import { readFileSync } from 'fs';
import { resolve } from 'path';

/**
 * @param {string} relativePath Path from this folder.
 * @return {string} File contents.
 */
function source(relativePath) {
	return readFileSync(resolve(__dirname, relativePath), 'utf8');
}

/**
 * The keys of a top-level object literal (`const NAME = { key: … };`).
 *
 * @param {string} code
 * @param {string} name Constant name.
 * @return {string[]} Keys.
 */
function objectKeys(code, name) {
	const body = code.match(new RegExp(`const ${name} = \\{\\n([^]*?)\\n\\};`));
	if (!body) {
		throw new Error(`${name} not found`);
	}

	return [...body[1].matchAll(/^\t(\w+):/gm)].map((match) => match[1]);
}

// The kinds the settings class declares as FIELD_TYPE_* constants.
const DECLARED_LITE_KINDS = [
	...source(
		'../../../includes/admin/settings/class-modula-settings.php'
	).matchAll(/const FIELD_TYPE_\w+\s*=\s*'(\w+)'/g),
].map((match) => match[1]);

// Kinds Lite sends without a constant: the settings class's REST buttons
// and the importer's gallery list.
const LITE_LITERAL_KINDS = ['button', 'checkbox_group'];

// Kinds Pro 3.0.16 sends through the settings filters: Image Guardian,
// the Default preset and the proofing emails.
const PRO_KINDS = [
	'toggle',
	'textarea',
	'post_picker',
	'select',
	'paragraph',
	'text',
	'image_select',
	'button',
	'code_editor',
];

// Kinds only a card with its own flow draws, by the ids of those cards.
const CARD_FIELD_KINDS = {
	button: ['diagnostics', 'image_proofing', 'migrate'],
	checkbox_group: ['migrate'],
	oauth: ['social_media'],
	credentials_group: ['social_media'],
	role: ['roles'],
	modula_ai: ['imageseo'],
	mcp_connections: ['mcp_connections'],
};

const FIELD_ROWS = objectKeys(source('FieldRow.jsx'), 'FIELD_ROWS');
const CARDS = objectKeys(source('SectionCards.jsx'), 'CARDS');

describe('field kinds', () => {
	it('reads the kinds and the maps', () => {
		expect(DECLARED_LITE_KINDS).toEqual(
			expect.arrayContaining(['toggle', 'role', 'mcp_connections'])
		);
		expect(FIELD_ROWS).toEqual(expect.arrayContaining(['toggle']));
		expect(CARDS).toEqual(expect.arrayContaining(['roles']));
	});

	it.each([
		...new Set([
			...DECLARED_LITE_KINDS,
			...LITE_LITERAL_KINDS,
			...PRO_KINDS,
		]),
	])('draws %s with a row or its own card', (kind) => {
		expect(
			FIELD_ROWS.includes(kind) || Object.hasOwn(CARD_FIELD_KINDS, kind)
		).toBe(true);
	});

	it.each(Object.entries(CARD_FIELD_KINDS))(
		'draws %s in cards with their own layout',
		(kind, cardIds) => {
			cardIds.forEach((cardId) => {
				expect(CARDS).toContain(cardId);
			});
		}
	);
});
