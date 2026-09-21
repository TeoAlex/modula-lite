/**
 * Seam: visitor root stack classification (classic vs modern / Beta).
 *
 * @jest-environment jsdom
 */

import {
	CLASSIC_VISITOR_ROOT_SELECTOR,
	MODERN_VISITOR_ROOT_CLASS,
	MODERN_VISITOR_ROOT_PENDING_SELECTOR,
	MODERN_VISITOR_ROOT_SELECTOR,
	VISITOR_GALLERY_ROOT_SELECTOR,
	isClassicVisitorRoot,
	isModernVisitorRoot,
} from './visitorRootClassification';

/**
 * @param {string[]} classes
 * @return {{ classList: { contains: (name: string) => boolean } }}
 */
function rootWithClasses(classes) {
	const set = new Set(classes);
	return {
		classList: {
			contains(name) {
				return set.has(name);
			},
		},
	};
}

describe('visitor root classification', () => {
	it('encodes the modern gallery root class as the single isolation hinge', () => {
		expect(MODERN_VISITOR_ROOT_CLASS).toBe('modula-gallery-modern');
		expect(VISITOR_GALLERY_ROOT_SELECTOR).toBe('.modula.modula-gallery');
		expect(MODERN_VISITOR_ROOT_SELECTOR).toBe(
			'.modula.modula-gallery.modula-gallery-modern'
		);
		expect(CLASSIC_VISITOR_ROOT_SELECTOR).toBe(
			'.modula.modula-gallery:not(.modula-gallery-modern)'
		);
	});

	it('treats a Beta root with the modern class as modern', () => {
		expect(
			isModernVisitorRoot(
				rootWithClasses([
					'modula',
					'modula-gallery',
					'modula-gallery-modern',
				])
			)
		).toBe(true);
		expect(
			isClassicVisitorRoot(
				rootWithClasses([
					'modula',
					'modula-gallery',
					'modula-gallery-modern',
				])
			)
		).toBe(false);
	});

	it('treats a classic root without the modern class as classic', () => {
		expect(
			isModernVisitorRoot(rootWithClasses(['modula', 'modula-gallery']))
		).toBe(false);
		expect(
			isClassicVisitorRoot(rootWithClasses(['modula', 'modula-gallery']))
		).toBe(true);
	});

	it('rejects missing roots and empty class lists', () => {
		expect(isModernVisitorRoot(null)).toBe(false);
		expect(isModernVisitorRoot(undefined)).toBe(false);
		expect(isModernVisitorRoot(rootWithClasses([]))).toBe(false);
		expect(isClassicVisitorRoot(null)).toBe(false);
		expect(isClassicVisitorRoot(undefined)).toBe(false);
		expect(isClassicVisitorRoot(rootWithClasses([]))).toBe(false);
	});

	it('requires the shared gallery shell classes for both stacks', () => {
		expect(
			isModernVisitorRoot(rootWithClasses(['modula-gallery-modern']))
		).toBe(false);
		expect(
			isClassicVisitorRoot(rootWithClasses(['modula-gallery-modern']))
		).toBe(false);
		expect(isClassicVisitorRoot(rootWithClasses(['modula']))).toBe(false);
		expect(isClassicVisitorRoot(rootWithClasses(['modula-gallery']))).toBe(
			false
		);
		expect(
			isModernVisitorRoot(
				rootWithClasses(['modula', 'modula-gallery-modern'])
			)
		).toBe(false);
	});

	it('classic mount ignores modern roots; modern pending mount ignores classic and already-mounted roots', () => {
		document.body.innerHTML = `
			<div id="jtg-1" class="modula modula-gallery"></div>
			<div id="modula-2" class="modula modula-gallery modula-gallery-modern"></div>
			<div id="modula-3" class="modula modula-gallery modula-gallery-modern modula-gallery-initialized"></div>
		`;

		expect(
			[...document.querySelectorAll(CLASSIC_VISITOR_ROOT_SELECTOR)].map(
				(el) => el.id
			)
		).toEqual(['jtg-1']);
		expect(
			[
				...document.querySelectorAll(
					MODERN_VISITOR_ROOT_PENDING_SELECTOR
				),
			].map((el) => el.id)
		).toEqual(['modula-2']);
	});
});
