/*
 * The DOM decodes entities in server copy, as in wp-admin. A plain block
 * comment: Jest reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */
import { buildSearchIndex, searchSettings } from './settingsPageModel';

/**
 * A projected card, as the tabs route's `shape=groups` response sends it.
 *
 * @param {string}   id     Subtab key.
 * @param {string}   label  Card label.
 * @param {Object[]} fields Config fields.
 * @return {Object} Card.
 */
function card(id, label, fields = []) {
	return { id, label, config: { fields } };
}

/**
 * The General group with the given sections.
 *
 * @param {...Object} sections Projected sections.
 * @return {Object[]} Groups.
 */
function general(...sections) {
	return [{ id: 'general', label: 'General', sections }];
}

const GALLERIES = {
	id: 'galleries',
	label: 'Galleries',
	cards: [
		card('standalone', 'Standalone pages', [
			{
				type: 'combo',
				fields: [
					{
						type: 'options_toggle',
						name: 'gallery.enable_rewrite',
						label: 'Galleries get their own page',
					},
					{
						type: 'paragraph',
						name: 'gallery.enable_rewrite_description',
						label: 'INFO',
					},
				],
			},
		]),
	],
};

const AI = {
	id: 'ai',
	label: 'AI',
	cards: [
		card('imageseo', 'Smart Captions', [
			{
				type: 'toggle',
				name: 'use_modula_ai',
				label: 'Write alt text, titles and captions with AI',
			},
		]),
	],
};

const search = (query, groups = general(GALLERIES, AI)) =>
	searchSettings(buildSearchIndex(groups), query);

describe('searchSettings', () => {
	it('finds a card by part of its title, with its path', () => {
		expect(search('smart')).toEqual([
			expect.objectContaining({
				label: 'Smart Captions',
				sectionId: 'ai',
				path: 'General / AI',
			}),
		]);
	});

	it('lists a card before the settings it holds', () => {
		expect(search('caption').map((result) => result.label)).toEqual([
			'Smart Captions',
			'Write alt text, titles and captions with AI',
		]);
	});

	it('finds a setting by its label, inside combos too', () => {
		expect(search('OWN PAGE')).toEqual([
			expect.objectContaining({
				label: 'Galleries get their own page',
				sectionId: 'galleries',
				path: 'General / Galleries',
			}),
		]);
	});

	it('leaves out display text such as paragraphs', () => {
		expect(search('info')).toEqual([]);
	});

	it('treats a blank query as no search', () => {
		expect(search('')).toBeNull();
		expect(search('   ')).toBeNull();
	});

	it('finds nothing for an unmatched query', () => {
		expect(search('zzzz')).toEqual([]);
	});

	it('finds a section by its name, before what it holds', () => {
		expect(search('galleries').map((result) => result.label)).toEqual([
			'Galleries',
			'Galleries get their own page',
		]);
	});

	it('finds an account by the name its row shows', () => {
		const groups = general({
			id: 'connections',
			label: 'Connections',
			cards: [
				card('social_media', 'Accounts', [
					{
						id: 'instagram',
						type: 'oauth',
						label: 'Instagram',
						title: 'Instagram',
					},
				]),
			],
		});

		expect(search('insta', groups)).toEqual([
			expect.objectContaining({
				label: 'Instagram',
				path: 'General / Connections',
			}),
		]);
	});

	it('lists a name once per section', () => {
		const role = (label) => ({
			type: 'role',
			label,
			fields: [{ type: 'toggle', label: 'Publish Galleries' }],
		});
		const groups = general({
			id: 'roles',
			label: 'Roles',
			cards: [card('roles', 'Roles', [role('Editor'), role('Author')])],
		});

		expect(search('publish', groups)).toHaveLength(1);
		expect(search('roles', groups)).toHaveLength(1);
	});

	it('matches the text of labels the server sent HTML-escaped', () => {
		const groups = general({
			id: 'ai',
			label: 'AI',
			cards: [card('imageseo', 'Captions &amp; alt text')],
		});

		expect(search('& alt', groups)).toEqual([
			expect.objectContaining({ label: 'Captions & alt text' }),
		]);
	});

	it('shows at most 12 results, in display order', () => {
		const fields = Array.from({ length: 20 }, (_, index) => ({
			type: 'toggle',
			label: `Option ${index + 1}`,
		}));
		const groups = general({
			id: 'galleries',
			label: 'Galleries',
			cards: [card('many', 'Many', fields)],
		});
		const results = search('option', groups);

		expect(results).toHaveLength(12);
		expect(results[0].label).toBe('Option 1');
		expect(results[11].label).toBe('Option 12');
	});

	it('finds cards and settings Pro adds to the projection', () => {
		const protection = {
			id: 'protection',
			label: 'Protection',
			cards: [
				card('image_guardian', 'Image Guardian', [
					{
						type: 'toggle',
						name: 'sitewide_enabled',
						label: 'Protect the whole site',
					},
				]),
			],
		};
		const groups = general(GALLERIES, protection);

		expect(search('guardian', groups)).toEqual([
			expect.objectContaining({
				label: 'Image Guardian',
				path: 'General / Protection',
			}),
		]);
		expect(search('whole site', groups)).toEqual([
			expect.objectContaining({ sectionId: 'protection' }),
		]);
	});

	it('finds a license card Pro registers by its label', () => {
		// As Pro 05 registers it: no config, which PHP sends as a list.
		const license = {
			id: 'license',
			label: 'License',
			cards: [
				{
					id: 'license',
					label: 'Modula Pro license',
					kind: 'license',
					config: [],
				},
			],
		};
		const groups = general(GALLERIES, license);

		expect(search('pro license', groups)).toEqual([
			expect.objectContaining({
				label: 'Modula Pro license',
				sectionId: 'license',
				path: 'General / License',
			}),
		]);
		expect(search('license', groups).map((result) => result.label)).toEqual(
			['License', 'Modula Pro license']
		);
	});

	it('gives every result its own id', () => {
		const ids = search('a').map((result) => result.id);

		expect(new Set(ids).size).toBe(ids.length);
	});
});
