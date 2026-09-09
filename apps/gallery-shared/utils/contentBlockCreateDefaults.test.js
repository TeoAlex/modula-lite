/**
 * Seam: Add new → Content block create defaults + tile overflow policy.
 *
 * @jest-environment node
 */

import fs from 'fs';
import path from 'path';
import {
	CONTENT_BLOCK_CREATE_DEFAULT_BACKGROUND,
	CONTENT_BLOCK_CREATE_DEFAULT_HEIGHT,
	CONTENT_BLOCK_CREATE_DEFAULT_WIDTH,
	DEFAULT_CONTENT_BLOCK_BACKGROUND,
} from './contentBlockContrast';
import { resolveContentBlockTileOverflow } from './contentBlockTileOverflow';

describe('content block create defaults', () => {
	it('keeps cleared/transparent fill as empty string (no migration of existing rows)', () => {
		expect(DEFAULT_CONTENT_BLOCK_BACKGROUND).toBe('');
	});

	it('uses a mid-tone rgba create fill that is not transparent', () => {
		expect(CONTENT_BLOCK_CREATE_DEFAULT_BACKGROUND).toMatch(
			/^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*[\d.]+\s*\)$/i
		);
		expect(CONTENT_BLOCK_CREATE_DEFAULT_BACKGROUND).not.toBe('');
		expect(CONTENT_BLOCK_CREATE_DEFAULT_BACKGROUND).not.toBe(
			DEFAULT_CONTENT_BLOCK_BACKGROUND
		);
	});

	it('uses a 4 × 2 create span (global for all gallery types)', () => {
		expect(CONTENT_BLOCK_CREATE_DEFAULT_WIDTH).toBe(4);
		expect(CONTENT_BLOCK_CREATE_DEFAULT_HEIGHT).toBe(2);
	});

	it('wires Add new builder to create defaults (not transparent / 2×2)', () => {
		const builderSrc = fs.readFileSync(
			path.join(
				__dirname,
				'../../gallery-editor/utils/embeddedGalleryItems.js'
			),
			'utf8'
		);
		expect(builderSrc).toMatch(/CONTENT_BLOCK_CREATE_DEFAULT_BACKGROUND/);
		expect(builderSrc).toMatch(/CONTENT_BLOCK_CREATE_DEFAULT_WIDTH/);
		expect(builderSrc).toMatch(/CONTENT_BLOCK_CREATE_DEFAULT_HEIGHT/);
		expect(builderSrc).not.toMatch(/width:\s*2\s*,/);
		expect(builderSrc).not.toMatch(/height:\s*2\s*,/);
	});
});

describe('content block tile overflow', () => {
	it('hides horizontal scroll and allows vertical overflow when needed', () => {
		expect(resolveContentBlockTileOverflow()).toEqual({
			overflowX: 'hidden',
			overflowY: 'auto',
		});
	});

	it('wires EmbeddedGalleryItem content shell to overflow helper', () => {
		const itemSrc = fs.readFileSync(
			path.join(__dirname, '../components/EmbeddedGalleryItem.jsx'),
			'utf8'
		);
		expect(itemSrc).toMatch(/resolveContentBlockTileOverflow/);
		expect(itemSrc).not.toMatch(/overflow:\s*['"]auto['"]/);
	});

	it('wires EmbeddedGalleryItem without inline carousel slide width', () => {
		const itemSrc = fs.readFileSync(
			path.join(__dirname, '../components/EmbeddedGalleryItem.jsx'),
			'utf8'
		);
		expect(itemSrc).toMatch(
			/inline width:100% overrides it and breaks peek/
		);
		expect(itemSrc).toMatch(/isCarouselSlide && rootFlexSizing\.width/);
	});
});
