/**
 * Seam: finalizeLightboxV6Runtime — Left/Right sidebar thumbs only on wide
 * viewports; narrow/mobile falls back to bottom modern (never keeps position left).
 *
 * @jest-environment jsdom
 */

describe('finalizeLightboxV6Runtime sidebar thumbs', () => {
	beforeEach(() => {
		window.matchMedia = jest.fn().mockImplementation((query) => ({
			matches: false,
			media: query,
			addEventListener: jest.fn(),
			removeEventListener: jest.fn(),
			addListener: jest.fn(),
			removeListener: jest.fn(),
			dispatchEvent: jest.fn(),
		}));
	});

	it('keeps left sidebar thumbs on a wide desktop viewport', async () => {
		const { finalizeLightboxV6Runtime } = await import(
			'./buildLightboxV6Opts'
		);
		const out = finalizeLightboxV6Runtime(
			{
				modulaThumbsPosition: 'left',
				Carousel: {
					Thumbs: { showOnStart: true, position: 'left' },
				},
			},
			{ isMobile: false, compactToolbar: false }
		);
		expect(out.mainTpl).toContain('has-thumbs-sidebar');
		expect(out.mainTpl).toContain('data-modula-thumbs-sidebar="left"');
		expect(out.Carousel.Thumbs.position).toBe('left');
		expect(out.Carousel.Thumbs.type).toBe('classic');
	});

	it('falls back to bottom modern when isMobile, without leaving position left', async () => {
		const { finalizeLightboxV6Runtime } = await import(
			'./buildLightboxV6Opts'
		);
		const out = finalizeLightboxV6Runtime(
			{
				modulaThumbsPosition: 'left',
				Carousel: {
					Thumbs: { showOnStart: true, position: 'left' },
				},
			},
			{ isMobile: true }
		);
		expect(out.mainTpl || '').not.toContain('has-thumbs-sidebar');
		expect(out.Carousel.Thumbs.position).toBe('bottom');
		expect(out.Carousel.Thumbs.type).toBe('modern');
		expect(out.Carousel.Thumbs.parentEl).toBeUndefined();
	});

	it('falls back to bottom modern on a compact narrow viewport without mobile UA', async () => {
		const { finalizeLightboxV6Runtime } = await import(
			'./buildLightboxV6Opts'
		);
		const out = finalizeLightboxV6Runtime(
			{
				modulaThumbsPosition: 'left',
				Carousel: {
					Thumbs: { showOnStart: true, position: 'left' },
				},
			},
			{ isMobile: false, compactToolbar: true }
		);
		expect(out.mainTpl || '').not.toContain('data-modula-thumbs-sidebar');
		expect(out.Carousel.Thumbs.position).toBe('bottom');
		expect(out.Carousel.Thumbs.type).toBe('modern');
	});
});
