/* eslint-env jest */
const fs = require('fs');
const path = require('path');
const {
	fixtureFromCapture,
	nativePageFromFixture,
	pageFromFixture,
} = require('./divi-legacy-fixtures.cjs');

describe('fixtureFromCapture', () => {
	test('replaces the gallery ID in content and meta, and no other number', () => {
		const captured = {
			content:
				'<!-- wp:divi/shortcode-module {"shortcodeName":"modula_gallery","innerHTML":"[modula_gallery gallery_select=\\u0022215328\\u0022][/modula_gallery]"} -->' +
				'[modula_gallery gallery_select="215328" _builder_version="4.27.4"][/modula_gallery]' +
				'<!-- /wp:divi/shortcode-module --><!-- page 2153281 -->',
			meta: {
				_et_pb_divi_4_content:
					'[modula_gallery gallery_select="215328"]',
				_et_pb_use_divi_5: 'on',
			},
		};

		expect(fixtureFromCapture(captured, 215328)).toEqual({
			content:
				'<!-- wp:divi/shortcode-module {"shortcodeName":"modula_gallery","innerHTML":"[modula_gallery gallery_select=\\u0022__MODULA_GALLERY_ID__\\u0022][/modula_gallery]"} -->' +
				'[modula_gallery gallery_select="__MODULA_GALLERY_ID__" _builder_version="4.27.4"][/modula_gallery]' +
				'<!-- /wp:divi/shortcode-module --><!-- page 2153281 -->',
			meta: {
				_et_pb_divi_4_content:
					'[modula_gallery gallery_select="__MODULA_GALLERY_ID__"]',
				_et_pb_use_divi_5: 'on',
			},
		});
	});

	test('refuses a capture whose content does not show the gallery', () => {
		const captured = {
			content: '[modula_gallery gallery_select="9"][/modula_gallery]',
			meta: {},
		};

		expect(() => fixtureFromCapture(captured, 215328)).toThrow(
			'The captured content does not contain gallery 215328.'
		);
	});

	test('leaves out the meta that names the captured page', () => {
		const captured = {
			content: '[modula_gallery gallery_select=215328][/modula_gallery]',
			meta: {
				_et_pb_ab_current_shortcode:
					'[et_pb_split_track id="216360" /]',
				_et_pb_post_settings_title:
					'Modula E2E divi legacy compat lite',
				_et_pb_use_builder: 'on',
			},
		};

		expect(fixtureFromCapture(captured, 215328).meta).toEqual({
			_et_pb_use_builder: 'on',
		});
	});
});

describe('pageFromFixture', () => {
	test('puts the gallery ID wherever the fixture has the placeholder', () => {
		const fixture = {
			content:
				'{"innerHTML":"[modula_gallery gallery_select=\\u0022__MODULA_GALLERY_ID__\\u0022]"}' +
				'[modula_gallery gallery_select="__MODULA_GALLERY_ID__"]',
			meta: {
				_et_pb_divi_4_content:
					'[modula_gallery gallery_select="__MODULA_GALLERY_ID__"]',
				_et_pb_use_builder: 'on',
			},
		};

		expect(pageFromFixture(fixture, 42)).toEqual({
			content:
				'{"innerHTML":"[modula_gallery gallery_select=\\u002242\\u0022]"}' +
				'[modula_gallery gallery_select="42"]',
			meta: {
				_et_pb_divi_4_content: '[modula_gallery gallery_select="42"]',
				_et_pb_use_builder: 'on',
			},
		});
	});

	test('refuses a fixture whose content has no placeholder', () => {
		const fixture = {
			content: '[modula_gallery gallery_select="215328"]',
			meta: {},
		};

		expect(() => pageFromFixture(fixture, 42)).toThrow(
			'The fixture content has no __MODULA_GALLERY_ID__ placeholder.'
		);
	});
});
describe('nativePageFromFixture', () => {
	test('puts the native Divi module with the gallery where the fixture keeps the wrapped one', () => {
		const fixture = {
			content:
				'<!-- wp:divi/column {"builderVersion":"5"} -->' +
				'<!-- wp:divi/shortcode-module {"shortcodeName":"modula_gallery","nonconvertible":"yes"} -->' +
				'[modula_gallery gallery_select=__MODULA_GALLERY_ID__][/modula_gallery]' +
				'<!-- /wp:divi/shortcode-module -->' +
				'<!-- /wp:divi/column -->',
			meta: {
				_et_pb_divi_4_content:
					'[modula_gallery gallery_select="__MODULA_GALLERY_ID__"]',
				_et_pb_use_divi_5: 'on',
			},
		};

		expect(nativePageFromFixture(fixture, 42)).toEqual({
			content:
				'<!-- wp:divi/column {"builderVersion":"5"} -->' +
				'<!-- wp:modula/divi-gallery {"gallery":{"innerContent":{"desktop":{"value":"42"}}}} /-->' +
				'<!-- /wp:divi/column -->',
			meta: { _et_pb_use_divi_5: 'on' },
		});
	});

	test('puts one native Divi module per gallery, in order, in the same column', () => {
		const fixture = {
			content:
				'<!-- wp:divi/column {"builderVersion":"5"} -->' +
				'<!-- wp:divi/shortcode-module {"shortcodeName":"modula_gallery","nonconvertible":"yes"} -->' +
				'[modula_gallery gallery_select=__MODULA_GALLERY_ID__][/modula_gallery]' +
				'<!-- /wp:divi/shortcode-module -->' +
				'<!-- /wp:divi/column -->',
			meta: {},
		};

		expect(nativePageFromFixture(fixture, 42, 7).content).toBe(
			'<!-- wp:divi/column {"builderVersion":"5"} -->' +
				'<!-- wp:modula/divi-gallery {"gallery":{"innerContent":{"desktop":{"value":"42"}}}} /-->' +
				'<!-- wp:modula/divi-gallery {"gallery":{"innerContent":{"desktop":{"value":"7"}}}} /-->' +
				'<!-- /wp:divi/column -->'
		);
	});

	test('leaves the column empty when given no gallery', () => {
		const fixture = {
			content:
				'<!-- wp:divi/column {"builderVersion":"5"} -->' +
				'<!-- wp:divi/shortcode-module {"shortcodeName":"modula_gallery","nonconvertible":"yes"} -->' +
				'[modula_gallery gallery_select=__MODULA_GALLERY_ID__][/modula_gallery]' +
				'<!-- /wp:divi/shortcode-module -->' +
				'<!-- /wp:divi/column -->',
			meta: {
				_et_pb_divi_4_content:
					'[modula_gallery gallery_select="__MODULA_GALLERY_ID__"]',
				_et_pb_use_divi_5: 'on',
			},
		};

		expect(nativePageFromFixture(fixture)).toEqual({
			content:
				'<!-- wp:divi/column {"builderVersion":"5"} -->' +
				'<!-- /wp:divi/column -->',
			meta: { _et_pb_use_divi_5: 'on' },
		});
	});

	test('refuses a fixture without the wrapped Divi module', () => {
		const fixture = {
			content: '[modula_gallery gallery_select="__MODULA_GALLERY_ID__"]',
			meta: {},
		};

		expect(() => nativePageFromFixture(fixture, 42)).toThrow(
			'The fixture content has no wrapped modula_gallery module.'
		);
	});
});

describe('committed Divi page fixtures', () => {
	/**
	 * @param {string} name Fixture file name without extension.
	 * @return {{content: string, meta: Object<string, string>}} Fixture.
	 */
	function fixture(name) {
		return JSON.parse(
			fs.readFileSync(
				path.join(__dirname, 'fixtures/divi-legacy', `${name}.json`),
				'utf8'
			)
		);
	}

	test.each(['divi4-page', 'compat-saved', 'migrated'])(
		'%s shows its gallery only through the placeholder',
		(name) => {
			const { content, meta } = fixture(name);
			const text = [content, ...Object.values(meta)].join('\n');

			expect(content).toMatch(
				/\[modula_gallery [^\]]*gallery_select="?__MODULA_GALLERY_ID__/
			);
			expect(text).not.toMatch(/gallery_select=("|\\u0022)?\d/);
			expect(meta).not.toHaveProperty('_et_pb_ab_current_shortcode');
		}
	);

	test.each(['divi4-page', 'compat-saved', 'migrated'])(
		'%s keeps the admin label and spacing that conversion must carry',
		(name) => {
			const { content } = fixture(name);

			expect(content).toMatch(
				/\[modula_gallery admin_label="Modula E2E label" [^\]]*custom_margin="11px\|\|22px\|\|false\|false" custom_padding="3px\|4px\|5px\|6px\|false\|false"/
			);
		}
	);

	test('divi4-page is Divi 4 content that Divi 5 has never opened', () => {
		const { content, meta } = fixture('divi4-page');

		expect(content).toMatch(/^\[et_pb_section /);
		expect(meta._et_pb_use_builder).toBe('on');
		expect(meta).not.toHaveProperty('_et_pb_use_divi_5');
	});

	test('migrated becomes a native Divi 5 page with one Divi module', () => {
		const { content, meta } = nativePageFromFixture(
			fixture('migrated'),
			42
		);

		expect(content).not.toContain('divi/shortcode-module');
		expect(content).not.toContain('modula_gallery');
		expect(
			content.match(/<!-- wp:modula\/divi-gallery [^>]*\/-->/g)
		).toEqual([
			'<!-- wp:modula/divi-gallery {"gallery":{"innerContent":{"desktop":{"value":"42"}}}} /-->',
		]);
		expect(content).toMatch(/<!-- \/wp:divi\/placeholder -->$/);
		expect(meta._et_pb_use_divi_5).toBe('on');
		expect(meta).not.toHaveProperty('_et_pb_divi_4_content');
	});

	test.each(['compat-saved', 'migrated'])(
		'%s keeps the Divi 4 module in the legacy wrapper Divi 5 stores',
		(name) => {
			const { content, meta } = fixture(name);

			expect(content).toContain(
				'<!-- wp:divi/shortcode-module {"builderVersion":"4.27.4","modulePreset":["default"],"shortcodeName":"modula_gallery","nonconvertible":"yes"'
			);
			expect(meta._et_pb_use_divi_5).toBe('on');
		}
	);
});
