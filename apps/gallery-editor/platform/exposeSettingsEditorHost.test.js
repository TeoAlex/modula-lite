/*
 * Seam: the host API Pro's gallery-editor extensions read
 * (`window.modula.settingsEditorHost`). Since spec decision 29 only Pro
 * 3.0.24 or newer loads in the new editor, and it adds its results as unsaved
 * changes: the host no longer offers the writes an older Pro made from inside
 * the editor on its own.
 *
 * @jest-environment jsdom
 */
import { exposeSettingsEditorHost } from './exposeSettingsEditorHost';

// Only the host's names are under test: its modules are stood in for.
jest.mock('gallery-shared/preview', () => ({}));
jest.mock('editor-shell', () => ({}));
jest.mock('editor-shell/logic', () => ({}));
jest.mock('./createTakeoverImportModal', () => ({}));
jest.mock('./ExtensionImportHostContext', () => ({}));
jest.mock('../components/import-dialog/TakeoverImportDialogShell', () => ({}));
jest.mock('../context/WatermarkPreviewSelectionContext', () => ({}));
jest.mock('../utils/videoTemplateItems', () => ({}));
jest.mock('../utils/openVideoMediaLibrary', () => ({}));
jest.mock('../utils/embeddedGalleryItems', () => ({}));
jest.mock('../utils/previewItemsCommit', () => ({}));
jest.mock('../form/useGallerySettingsForm', () => ({}));
jest.mock('../form/GallerySettingsFormContext', () => ({}));
jest.mock('../hooks/useGalleryEditorChanges', () => ({
	useGalleryEditorChanges: () => null,
}));
jest.mock('../hooks/useImmediateGalleryAction', () => ({
	useImmediateGalleryAction: () => null,
}));
jest.mock('../query/useGalleryBootstrapQuery', () => ({}));
jest.mock('../logic/groupedFieldWrite', () => ({}));

describe('the settings editor host', () => {
	beforeEach(() => {
		delete window.modula;
		exposeSettingsEditorHost();
	});

	it.each([
		'runFoldersToGalleryPipeline',
		'runZipAttachmentPipeline',
		'saveMergedGalleryItems',
		'useTakeoverSaveStatus',
	])('no longer offers %s (an older Pro’s own write path)', (name) => {
		expect(window.modula.settingsEditorHost).not.toHaveProperty(name);
	});

	it.each([
		'useGalleryEditorChanges',
		'importFoldersToMediaLibrary',
		'importZipToMediaLibrary',
		'useImmediateGalleryAction',
		'galleryUploadPost',
	])('offers %s, which Pro 3.0.24 uses', (name) => {
		expect(window.modula.settingsEditorHost).toHaveProperty(name);
	});
});
