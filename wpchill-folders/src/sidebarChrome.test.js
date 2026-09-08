/**
 * Media Library sidebar width clamp, persistence, and collapse layout.
 *
 * @jest-environment jsdom
 */

import { FOLDER_VIEW_ALL, FOLDER_VIEW_UNCATEGORIZED } from './mediaLibraryView';
import {
	SIDEBAR_WIDTH_DEFAULT,
	SIDEBAR_WIDTH_MAX,
	SIDEBAR_WIDTH_MIN,
	clampSidebarWidth,
	mediaLayoutClassName,
	mediaLayoutRemainingHeightStyle,
	nextWidthFromPointer,
	parseSidebarChrome,
	readSidebarChrome,
	remainingAdminContentHeight,
	sidebarChromeStorageKey,
	shouldRenderExpandControl,
	sidebarHostClassNames,
	sidebarHostStyle,
	syncMediaLayoutRemainingHeight,
	syncModalBrowserSidebarWidth,
	writeSidebarChrome,
} from './sidebarChrome';

/**
 * @return {{ data: Object, getItem: Function, setItem: Function }}
 */
function memoryStorage() {
	return {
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
}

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
	it('reads width, modalWidth, collapsed, and folderView from a stored object, clamping widths', () => {
		expect(
			parseSidebarChrome({
				width: 320,
				modalWidth: 280,
				collapsed: true,
				folderView: FOLDER_VIEW_UNCATEGORIZED,
			})
		).toEqual({
			width: 320,
			modalWidth: 280,
			collapsed: true,
			folderView: FOLDER_VIEW_UNCATEGORIZED,
		});
		expect(
			parseSidebarChrome({ width: 12, collapsed: 'yes', folderView: 9 })
		).toEqual({
			width: SIDEBAR_WIDTH_MIN,
			modalWidth: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
			folderView: 9,
		});
	});

	it('defaults missing or invalid payloads to expanded default widths and All', () => {
		expect(parseSidebarChrome(null)).toEqual({
			width: SIDEBAR_WIDTH_DEFAULT,
			modalWidth: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
			folderView: FOLDER_VIEW_ALL,
		});
		expect(parseSidebarChrome('nope')).toEqual({
			width: SIDEBAR_WIDTH_DEFAULT,
			modalWidth: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
			folderView: FOLDER_VIEW_ALL,
		});
		expect(parseSidebarChrome({ width: 240, collapsed: false })).toEqual({
			width: 240,
			modalWidth: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
			folderView: FOLDER_VIEW_ALL,
		});
		expect(
			parseSidebarChrome({
				width: 240,
				collapsed: false,
				folderView: 'nope',
			})
		).toEqual({
			width: 240,
			modalWidth: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
			folderView: FOLDER_VIEW_ALL,
		});
	});
});

describe('readSidebarChrome / writeSidebarChrome', () => {
	it('round-trips chrome through storage for that user, including last view and modalWidth', () => {
		const storage = memoryStorage();

		expect(readSidebarChrome(storage, 3)).toEqual({
			width: SIDEBAR_WIDTH_DEFAULT,
			modalWidth: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
			folderView: FOLDER_VIEW_ALL,
		});

		writeSidebarChrome(storage, 3, {
			width: 400,
			modalWidth: 300,
			collapsed: true,
			folderView: 12,
		});
		expect(readSidebarChrome(storage, 3)).toEqual({
			width: 400,
			modalWidth: 300,
			collapsed: true,
			folderView: 12,
		});
		expect(readSidebarChrome(storage, 9)).toEqual({
			width: SIDEBAR_WIDTH_DEFAULT,
			modalWidth: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
			folderView: FOLDER_VIEW_ALL,
		});
	});

	it('keeps the last width when collapsing so expand can restore it', () => {
		const storage = memoryStorage();

		writeSidebarChrome(storage, 1, {
			width: 360,
			collapsed: false,
			folderView: FOLDER_VIEW_UNCATEGORIZED,
		});
		writeSidebarChrome(storage, 1, {
			width: 360,
			collapsed: true,
		});
		expect(readSidebarChrome(storage, 1)).toEqual({
			width: 360,
			modalWidth: SIDEBAR_WIDTH_DEFAULT,
			collapsed: true,
			folderView: FOLDER_VIEW_UNCATEGORIZED,
		});
	});

	it('writing width or collapse does not wipe folderView or modalWidth; writing modalWidth keeps library chrome', () => {
		const storage = memoryStorage();

		writeSidebarChrome(storage, 2, {
			width: 360,
			modalWidth: 260,
			collapsed: true,
			folderView: 7,
		});
		writeSidebarChrome(storage, 2, { width: 400, collapsed: false });
		expect(readSidebarChrome(storage, 2)).toEqual({
			width: 400,
			modalWidth: 260,
			collapsed: false,
			folderView: 7,
		});

		writeSidebarChrome(storage, 2, {
			folderView: FOLDER_VIEW_UNCATEGORIZED,
		});
		expect(readSidebarChrome(storage, 2)).toEqual({
			width: 400,
			modalWidth: 260,
			collapsed: false,
			folderView: FOLDER_VIEW_UNCATEGORIZED,
		});

		writeSidebarChrome(storage, 2, { modalWidth: 320 });
		expect(readSidebarChrome(storage, 2)).toEqual({
			width: 400,
			modalWidth: 320,
			collapsed: false,
			folderView: FOLDER_VIEW_UNCATEGORIZED,
		});
	});

	it('ignores corrupt JSON and missing fields as All with width/collapse defaults', () => {
		const storage = memoryStorage();
		storage.setItem(sidebarChromeStorageKey(4), '{not-json');
		expect(readSidebarChrome(storage, 4)).toEqual({
			width: SIDEBAR_WIDTH_DEFAULT,
			modalWidth: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
			folderView: FOLDER_VIEW_ALL,
		});

		storage.setItem(
			sidebarChromeStorageKey(4),
			JSON.stringify({ width: 300 })
		);
		expect(readSidebarChrome(storage, 4)).toEqual({
			width: 300,
			modalWidth: SIDEBAR_WIDTH_DEFAULT,
			collapsed: false,
			folderView: FOLDER_VIEW_ALL,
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
	it('applies the clamped library width on the Media Library and modalWidth in the modal', () => {
		expect(
			sidebarHostStyle({
				collapsed: false,
				width: 300,
				modalWidth: 260,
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
				modalWidth: 260,
				libraryMode: 'modal',
			})
		).toEqual({
			flexBasis: '260px',
			width: '260px',
		});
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

describe('syncModalBrowserSidebarWidth', () => {
	it('writes the clamped modal width custom property onto the attachments-browser', () => {
		const browser = document.createElement('div');
		expect(syncModalBrowserSidebarWidth(browser, 300)).toBe(300);
		expect(
			browser.style.getPropertyValue(
				'--wpchill-folders-modal-sidebar-width'
			)
		).toBe('300px');
		expect(syncModalBrowserSidebarWidth(browser, 12)).toBe(
			SIDEBAR_WIDTH_MIN
		);
		expect(syncModalBrowserSidebarWidth(null, 240)).toBe(0);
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

describe('remainingAdminContentHeight', () => {
	it('returns the pixels from the layout top to the WP footer top', () => {
		expect(
			remainingAdminContentHeight({
				layoutTop: 120,
				footerTop: 900,
			})
		).toBe(780);
	});

	it('does not go negative when the footer sits above the layout', () => {
		expect(
			remainingAdminContentHeight({
				layoutTop: 400,
				footerTop: 320,
			})
		).toBe(0);
	});

	it('treats missing or non-finite box edges as zero remaining height', () => {
		expect(remainingAdminContentHeight()).toBe(0);
		expect(
			remainingAdminContentHeight({
				layoutTop: 'top',
				footerTop: 900,
			})
		).toBe(0);
	});
});

describe('mediaLayoutRemainingHeightStyle', () => {
	it('sets the remaining-height custom property on desktop upload.php', () => {
		expect(
			mediaLayoutRemainingHeightStyle({
				remainingHeight: 640.4,
				stacked: false,
			})
		).toEqual({
			'--wpchill-folders-remaining-height': '640px',
		});
	});

	it('leaves height to CSS on stacked/narrow layout', () => {
		expect(
			mediaLayoutRemainingHeightStyle({
				remainingHeight: 640,
				stacked: true,
			})
		).toEqual({});
	});

	it('omits the custom property when remaining height is not a positive length', () => {
		expect(
			mediaLayoutRemainingHeightStyle({
				remainingHeight: 0,
				stacked: false,
			})
		).toEqual({});
		expect(
			mediaLayoutRemainingHeightStyle({
				remainingHeight: 'tall',
				stacked: false,
			})
		).toEqual({});
	});
});

describe('syncMediaLayoutRemainingHeight', () => {
	/**
	 * @param {number} top Bounding-box top.
	 * @return {HTMLElement}
	 */
	function box(top) {
		const el = document.createElement('div');
		el.getBoundingClientRect = () => ({
			top,
			bottom: top,
			left: 0,
			right: 0,
			width: 0,
			height: 0,
			x: 0,
			y: top,
			toJSON() {
				return {};
			},
		});
		return el;
	}

	it('writes remaining height onto the layout so the rail can meet the footer', () => {
		const layout = box(120);
		const footer = box(900);

		syncMediaLayoutRemainingHeight(layout, footer, false);

		expect(
			layout.style.getPropertyValue('--wpchill-folders-remaining-height')
		).toBe('780px');
	});

	it('clears remaining height on stacked layout so the rail stays capped', () => {
		const layout = box(120);
		const footer = box(900);
		layout.style.setProperty('--wpchill-folders-remaining-height', '780px');

		syncMediaLayoutRemainingHeight(layout, footer, true);

		expect(
			layout.style.getPropertyValue('--wpchill-folders-remaining-height')
		).toBe('');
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
