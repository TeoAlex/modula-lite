/**
 * Seam: the “Download all” button both editors draw from `download.*` (the
 * gallery canvas and the Pro albums canvas, album-editor-1to1 ticket 13).
 */
import {
	resolveDownloadAllButtonLook,
	shouldRenderDownloadAllAtPlacement,
	shouldShowDownloadAllButton,
	shouldShowDownloadAllGalleryButton,
} from './downloadAllButton';

describe('shouldShowDownloadAllButton', () => {
	it('needs both the download extension and the Download all toggle', () => {
		expect(
			shouldShowDownloadAllButton({
				enableDownload: true,
				downloadAllGalleryButton: true,
			})
		).toBe(true);
		expect(
			shouldShowDownloadAllButton({
				enableDownload: false,
				downloadAllGalleryButton: true,
			})
		).toBe(false);
		expect(
			shouldShowDownloadAllButton({
				enableDownload: '1',
				downloadAllGalleryButton: 0,
			})
		).toBe(false);
		expect(shouldShowDownloadAllButton(undefined)).toBe(false);
	});

	it('still hides the gallery button on video galleries', () => {
		const download = {
			enableDownload: true,
			downloadAllGalleryButton: true,
		};

		expect(
			shouldShowDownloadAllGalleryButton({
				general: { type: 'video' },
				download,
			})
		).toBe(false);
		expect(
			shouldShowDownloadAllGalleryButton({
				general: { type: 'grid' },
				download,
			})
		).toBe(true);
	});
});

describe('shouldRenderDownloadAllAtPlacement', () => {
	it('places the button by “Where it sits”, below by default', () => {
		expect(
			shouldRenderDownloadAllAtPlacement('above_gallery', 'above')
		).toBe(true);
		expect(
			shouldRenderDownloadAllAtPlacement('above_gallery', 'below')
		).toBe(false);
		expect(
			shouldRenderDownloadAllAtPlacement('above_below_gallery', 'above')
		).toBe(true);
		expect(
			shouldRenderDownloadAllAtPlacement('above_below_gallery', 'below')
		).toBe(true);
		expect(shouldRenderDownloadAllAtPlacement('', 'below')).toBe(true);
		expect(shouldRenderDownloadAllAtPlacement(undefined, 'above')).toBe(
			false
		);
	});
});

describe('resolveDownloadAllButtonLook', () => {
	it('follows the label, icon, alignment and colors', () => {
		expect(
			resolveDownloadAllButtonLook({
				downloadAllLabel: ' Get the album ',
				downloadAllGalleryButtonIcon: true,
				downloadAllHposition: 'right',
				downloadAllColor: '#ff0000',
				downloadAllBackgroundColor: 'rgb(0, 0, 255)',
				downloadAllGalleryIconColor: ' #00ff00 ',
			})
		).toEqual({
			label: 'Get the album',
			showIcon: true,
			hposition: 'right',
			textColor: '#ff0000',
			backgroundColor: 'rgb(0, 0, 255)',
			iconColor: '#00ff00',
		});
	});

	it('leaves the defaults to the caller and the theme when unset', () => {
		expect(
			resolveDownloadAllButtonLook({
				downloadAllLabel: '  ',
				downloadAllGalleryButtonIcon: false,
				downloadAllHposition: 'middle',
				downloadAllColor: '',
			})
		).toEqual({
			label: '',
			showIcon: false,
			hposition: 'center',
			textColor: '',
			backgroundColor: '',
			iconColor: '',
		});
		expect(resolveDownloadAllButtonLook(undefined).hposition).toBe(
			'center'
		);
	});
});
