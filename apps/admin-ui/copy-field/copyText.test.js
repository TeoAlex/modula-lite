/*
 * The fallback copies from a textarea in the DOM. A plain block comment:
 * Jest reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */
import { copyText } from './copyText';

/**
 * Replaces `navigator.clipboard` for one test; `undefined` removes it, as
 * outside a secure context (plain-HTTP site that isn't localhost).
 *
 * @param {Object|undefined} clipboard
 */
function setClipboard(clipboard) {
	Object.defineProperty(window.navigator, 'clipboard', {
		value: clipboard,
		configurable: true,
	});
}

describe('copyText', () => {
	let copiedText;

	beforeEach(() => {
		copiedText = null;
		document.execCommand = jest.fn(() => {
			copiedText = document.querySelector('textarea')?.value;
			return true;
		});
	});

	afterEach(() => {
		setClipboard(undefined);
		delete document.execCommand;
	});

	it('writes through the Clipboard API when it is available', async () => {
		const writeText = jest.fn(() => Promise.resolve());
		setClipboard({ writeText });

		await copyText('[modula_all_galleries]');

		expect(writeText).toHaveBeenCalledWith('[modula_all_galleries]');
		expect(document.execCommand).not.toHaveBeenCalled();
	});

	it('copies through the fallback when the Clipboard API is missing', async () => {
		setClipboard(undefined);

		await copyText('[modula_all_galleries]');

		expect(document.execCommand).toHaveBeenCalledWith('copy');
		expect(copiedText).toBe('[modula_all_galleries]');
		expect(document.querySelector('textarea')).toBeNull();
	});

	it('copies through the fallback when the Clipboard API refuses', async () => {
		setClipboard({
			writeText: () => Promise.reject(new Error('NotAllowedError')),
		});

		await copyText('[modula_all_galleries]');

		expect(copiedText).toBe('[modula_all_galleries]');
	});

	it('rejects when the Clipboard API is missing and the fallback copies nothing', async () => {
		setClipboard(undefined);
		document.execCommand = jest.fn(() => false);

		await expect(copyText('[modula_all_galleries]')).rejects.toThrow();
		expect(document.querySelector('textarea')).toBeNull();
	});

	it('rejects when the fallback throws', async () => {
		setClipboard(undefined);
		document.execCommand = jest.fn(() => {
			throw new Error('SecurityError');
		});

		await expect(copyText('[modula_all_galleries]')).rejects.toThrow(
			'SecurityError'
		);
		expect(document.querySelector('textarea')).toBeNull();
	});
});
