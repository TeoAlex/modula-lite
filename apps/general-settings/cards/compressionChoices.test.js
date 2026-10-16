import { compressionChoices } from './compressionChoices';

// The settings class's compression select options (modula_speedup).
const SERVER_OPTIONS = [
	{ label: 'Lossless Compresion', value: 'lossless' },
	{ label: 'Lossy Compresion', value: 'lossy' },
	{ label: 'Glossy Compresion', value: 'glossy' },
	{ label: 'Disable Compresion', value: 'disabled' },
];

describe('compressionChoices', () => {
	it('offers the design’s three choices, without Disable (the toggle owns it)', () => {
		expect(compressionChoices(SERVER_OPTIONS)).toEqual([
			{ value: 'lossless', label: 'Lossless' },
			{ value: 'lossy', label: 'Lossy' },
			{ value: 'glossy', label: 'Glossy' },
		]);
	});

	it('offers only the choices the server still sends', () => {
		expect(
			compressionChoices([
				{ label: 'Glossy Compresion', value: 'glossy' },
				{ label: 'Something new', value: 'ultra' },
			])
		).toEqual([{ value: 'glossy', label: 'Glossy' }]);
	});

	it('offers nothing when the field has no options', () => {
		expect(compressionChoices(undefined)).toEqual([]);
	});
});
