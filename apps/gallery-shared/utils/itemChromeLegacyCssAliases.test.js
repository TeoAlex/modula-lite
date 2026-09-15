/**
 * Seam: dual-class aliases for pre-3.0 / JTG item chrome CSS selectors.
 *
 * @jest-environment node
 */

import {
	ITEM_DESCRIPTION_CLASS_NAME,
	ITEM_SOCIAL_CLASS_NAME,
	ITEM_TITLE_CLASS_NAME,
	buildItemDescriptionClassName,
	buildItemSocialClassName,
	buildItemTitleClassName,
} from './itemChromeLegacyCssAliases';

describe('item chrome legacy CSS aliases', () => {
	it('keeps modula-title and jtg-title together', () => {
		expect(ITEM_TITLE_CLASS_NAME).toBe('modula-title jtg-title');
		expect(buildItemTitleClassName()).toBe('modula-title jtg-title');
	});

	it('keeps jtg-description (primary) and adds modula-description', () => {
		expect(ITEM_DESCRIPTION_CLASS_NAME).toBe(
			'jtg-description modula-description'
		);
		expect(buildItemDescriptionClassName('description')).toBe(
			'jtg-description modula-description description'
		);
	});

	it('keeps modula-social and jtg-social together', () => {
		expect(ITEM_SOCIAL_CLASS_NAME).toBe('modula-social jtg-social');
		expect(buildItemSocialClassName('extra')).toBe(
			'modula-social jtg-social extra'
		);
	});
});
