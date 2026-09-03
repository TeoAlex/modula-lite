/**
 * Media Library sidebar width clamp, persistence, and collapse layout.
 */

import {
	SIDEBAR_WIDTH_DEFAULT,
	SIDEBAR_WIDTH_MAX,
	SIDEBAR_WIDTH_MIN,
	clampSidebarWidth,
	mediaLayoutClassName,
	nextWidthFromPointer,
	parseSidebarChrome,
	readSidebarChrome,
	sidebarChromeStorageKey,
	shouldRenderExpandControl,
	sidebarHostClassNames,
	sidebarHostStyle,
	writeSidebarChrome,
} from './sidebarChrome';

describe('clampSidebarWidth', () => {
	it('clamps to the documented 180–480 range and rounds', () => {
		expect(clampSidebarWidth(179)).toBe(SIDEBAR_WIDTH_MIN);
		expect(clampSidebarWidth(180)).toBe(180);
		expect(clampSidebarWidth(240.6)).toBe(241);
		expect(clampSidebarWidth(480)).toBe(480);
		expect(clampSidebarWidth(481)).toBe(SIDEBAR_WIDTH_MAX);
	});

	it('falls back to the default width for non-finite values', () => {
		expect(clampSidebarWidth(undefined)).toBe(SIDEBAR_WIDTH_DEFAULT);
		expect(clampSidebarWidth('wide')).toBe(SIDEBAR_WIDTH_DEFAULT);
		expect(clampSidebarWidth(Number.NaN)).toBe(SIDEBAR_WIDTH_DEFAULT);
	});
});

describe('nextWidthFromPointer', () => {
	it('adds pointer delta to the start width then clamps', () => {
		expect(
			nextWidthFromPointer({
				startWidth: 240,
				startX: 100,
				clientX: 160,
			})
		).toBe(300);
		expect(
			nextWidthFromPointer({
				startWidth: 240,
				startX: 100,
				clientX: 10,
			})
		).toBe(SIDEBAR_WIDTH_MIN);
	});
});

describe('sidebarChromeStorageKey', () => {
	it('namespaces chrome per WordPress user id', () => {
		expect(sidebarChromeStorageKey(7)).toBe(
			'wpchill-folders-sidebar-chrome:7'
		);
		expect(sidebarChromeStorageKey(0)).toBe(
			'wpchill-folders-sidebar-chrome:0'
		);
		expect(sidebarChromeStorageKey(undefined)).toBe(
			'wpchill-folders-sidebar-chrome:0'
		);
	});
});

describe('parseSidebarChrome', () => {
	it('reads width and collapsed from a stored object, clamping width', () => {
		expect(
			parseSidebarChrome({ width: 320, collapsed: true })
		).toEqual({
			width: 320,
			collapsed: true,
		});
		expect(parseSidebarChrome({ width: 12, collapsed: 'yes' })).toEqual({
			width: SIDEBAR_WIDTH_MIN,
			collapsed: false,
		});
	});

	it('defaults missing or invalid payloads to expanded default width', () => {
		expect(parseSidebarChrome(null)).toEqual({
			width: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
		});
		expect(parseSidebarChrome('nope')).toEqual({
			width: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
		});
	});
});

describe('readSidebarChrome / writeSidebarChrome', () => {
	it('round-trips chrome through storage for that user', () => {
		const storage = {
			data: {},
			getItem(key) {
				return Object.prototype.hasOwnProperty.call(this.data, key)
					? this.data[key]
					: null;
			},
			setItem(key, value) {
				this.data[key] = String(value);
			},
		};

		expect(readSidebarChrome(storage, 3)).toEqual({
			width: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
		});

		writeSidebarChrome(storage, 3, { width: 400, collapsed: true });
		expect(readSidebarChrome(storage, 3)).toEqual({
			width: 400,
			collapsed: true,
		});
		expect(readSidebarChrome(storage, 9).collapsed).toBe(false);
	});

	it('keeps the last width when collapsing so expand can restore it', () => {
		const storage = {
			data: {},
			getItem(key) {
				return Object.prototype.hasOwnProperty.call(this.data, key)
					? this.data[key]
					: null;
			},
			setItem(key, value) {
				this.data[key] = String(value);
			},
		};

		writeSidebarChrome(storage, 1, { width: 360, collapsed: false });
		writeSidebarChrome(storage, 1, {
			width: 360,
			collapsed: true,
		});
		expect(readSidebarChrome(storage, 1)).toEqual({
			width: 360,
			collapsed: true,
		});
	});
});

describe('sidebarHostClassNames', () => {
	it('adds is-collapsed on upload.php hosts, never on the media modal', () => {
		expect(
			sidebarHostClassNames({
				collapsed: true,
				libraryMode: 'grid',
			})
		).toContain('is-collapsed');
		expect(
			sidebarHostClassNames({
				collapsed: true,
				libraryMode: 'list',
			})
		).toContain('is-collapsed');
		expect(
			sidebarHostClassNames({
				collapsed: true,
				libraryMode: 'modal',
			})
		).not.toContain('is-collapsed');
	});
});

describe('sidebarHostStyle', () => {
	it('applies the clamped width on the Media Library, not the modal', () => {
		expect(
			sidebarHostStyle({
				collapsed: false,
				width: 300,
				libraryMode: 'grid',
			})
		).toEqual({
			flexBasis: '300px',
			width: '300px',
		});
		expect(
			sidebarHostStyle({
				collapsed: false,
				width: 300,
				libraryMode: 'modal',
			})
		).toEqual({});
	});

	it('uses a thin strip when collapsed so the grid can grow', () => {
		expect(
			sidebarHostStyle({
				collapsed: true,
				width: 360,
				libraryMode: 'grid',
			})
		).toEqual({
			flexBasis: '36px',
			width: '36px',
		});
	});
});

describe('mediaLayoutClassName', () => {
	it('marks the layout when the sidebar is collapsed', () => {
		expect(mediaLayoutClassName(false)).toBe(
			'wpchill-folders-media-layout'
		);
		expect(mediaLayoutClassName(true)).toBe(
			'wpchill-folders-media-layout is-sidebar-collapsed'
		);
	});
});

describe('shouldRenderExpandControl', () => {
	it('renders expand only when the Media Library sidebar is collapsed', () => {
		expect(
			shouldRenderExpandControl({
				collapsed: true,
				libraryMode: 'grid',
			})
		).toBe(true);
		expect(
			shouldRenderExpandControl({
				collapsed: false,
				libraryMode: 'grid',
			})
		).toBe(false);
		expect(
			shouldRenderExpandControl({
				collapsed: true,
				libraryMode: 'modal',
			})
		).toBe(false);
	});
});
