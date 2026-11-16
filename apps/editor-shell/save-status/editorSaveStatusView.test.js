/**
 * Seam: the top bar's save state while some parts save on an editor save and
 * others still autosave through the write queue (spec tickets 02–08).
 */

import { mergeEditorSaveStatus } from './editorSaveStatusView';

const QUEUE_SAVED = { status: 'saved', saveErrorMessage: '' };

/**
 * @param {string}  status
 * @param {Object}  [extra]
 * @param {boolean} [extra.hasUnsavedChanges]
 * @param {string}  [extra.errorMessage]
 */
function session(status, extra = {}) {
	return {
		status,
		hasUnsavedChanges: status === 'unsaved',
		errorMessage: '',
		...extra,
	};
}

describe('mergeEditorSaveStatus', () => {
	it('is the queue state when the editor has no save session', () => {
		expect(
			mergeEditorSaveStatus(
				{ status: 'unsaved', saveErrorMessage: '' },
				null
			)
		).toEqual({ status: 'unsaved', errorMessage: '', canRetry: false });
	});

	it('shows Unsaved for unsaved session parts while the queue reports saved', () => {
		expect(mergeEditorSaveStatus(QUEUE_SAVED, session('unsaved'))).toEqual({
			status: 'unsaved',
			errorMessage: '',
			canRetry: false,
		});
	});

	it('shows Saving while an autosave write runs, even with unsaved session parts', () => {
		expect(
			mergeEditorSaveStatus(
				{ status: 'saving', saveErrorMessage: '' },
				session('unsaved')
			).status
		).toBe('saving');
	});

	it('shows Saving while the session saves and the queue is idle', () => {
		expect(
			mergeEditorSaveStatus(QUEUE_SAVED, session('saving')).status
		).toBe('saving');
	});

	it('shows Unsaved for a pending autosave while the session is saved', () => {
		expect(
			mergeEditorSaveStatus(
				{ status: 'unsaved', saveErrorMessage: '' },
				session('saved')
			).status
		).toBe('unsaved');
	});

	it('is saved only when both are saved', () => {
		expect(mergeEditorSaveStatus(QUEUE_SAVED, session('saved'))).toEqual({
			status: 'saved',
			errorMessage: '',
			canRetry: false,
		});
	});

	it('shows a failed editor save with its message and offers Retry', () => {
		expect(
			mergeEditorSaveStatus(
				{ status: 'saving', saveErrorMessage: '' },
				session('error', { errorMessage: 'Offline' })
			)
		).toEqual({ status: 'error', errorMessage: 'Offline', canRetry: true });
	});

	it('shows Saving during Retry, not the queue failure the retried part left', () => {
		expect(
			mergeEditorSaveStatus(
				{ status: 'error', saveErrorMessage: 'Title failed' },
				session('saving')
			)
		).toEqual({ status: 'saving', errorMessage: '', canRetry: false });
	});

	it('shows a failed autosave write without Retry; the next edit retries it', () => {
		expect(
			mergeEditorSaveStatus(
				{ status: 'error', saveErrorMessage: 'Items failed' },
				session('unsaved')
			)
		).toEqual({
			status: 'error',
			errorMessage: 'Items failed',
			canRetry: false,
		});
	});
});
