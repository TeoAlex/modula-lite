/**
 * Seam: Modula AI local-host detection, locale→language map, generate UI state.
 *
 * @jest-environment node
 */

import {
	isLocalSiteHost,
	mapWpLocaleToAiLanguage,
	resolveModulaAiGenerateUiState,
} from './modulaAiAvailability';

describe('isLocalSiteHost', () => {
	it('treats localhost, loopback IPv4, and IPv6 as local', () => {
		expect(isLocalSiteHost('localhost')).toBe(true);
		expect(isLocalSiteHost('LOCALHOST')).toBe(true);
		expect(isLocalSiteHost('127.0.0.1')).toBe(true);
		expect(isLocalSiteHost('[::1]')).toBe(true);
		expect(isLocalSiteHost('::1')).toBe(true);
	});

	it('treats *.local hostnames as local', () => {
		expect(isLocalSiteHost('modula.local')).toBe(true);
		expect(isLocalSiteHost('site.Local')).toBe(true);
	});

	it('does not treat public hosts as local', () => {
		expect(isLocalSiteHost('example.com')).toBe(false);
		expect(isLocalSiteHost('wp-modula.com')).toBe(false);
		expect(isLocalSiteHost('192.168.1.10')).toBe(false);
	});

	it('returns false for empty or invalid host', () => {
		expect(isLocalSiteHost('')).toBe(false);
		expect(isLocalSiteHost(null)).toBe(false);
		expect(isLocalSiteHost(undefined)).toBe(false);
	});
});

describe('mapWpLocaleToAiLanguage', () => {
	const codes = ['en', 'ro', 'de', 'fr', 'zh', 'zh-TW'];

	it('maps full WP locales to short AI language codes', () => {
		expect(mapWpLocaleToAiLanguage('en_US', codes)).toBe('en');
		expect(mapWpLocaleToAiLanguage('ro_RO', codes)).toBe('ro');
		expect(mapWpLocaleToAiLanguage('de_DE', codes)).toBe('de');
	});

	it('matches exact list values including regional variants', () => {
		expect(mapWpLocaleToAiLanguage('zh-TW', codes)).toBe('zh-TW');
		expect(mapWpLocaleToAiLanguage('zh_TW', codes)).toBe('zh-TW');
	});

	it('falls back to en when locale has no match', () => {
		expect(mapWpLocaleToAiLanguage('xx_YY', codes)).toBe('en');
		expect(mapWpLocaleToAiLanguage('', codes)).toBe('en');
	});
});

describe('resolveModulaAiGenerateUiState', () => {
	it('when unavailable on localhost: hides field generate and disables primary with localhost label', () => {
		expect(
			resolveModulaAiGenerateUiState({
				unavailableOnLocalhost: true,
				aiConfigured: true,
				aiBusy: false,
			})
		).toEqual({
			showFieldGenerate: false,
			primaryDisabled: true,
			primaryLabelKey: 'unavailable_localhost',
			primaryAction: 'none',
		});
	});

	it('when configured and available: shows field generate and generate-all primary', () => {
		expect(
			resolveModulaAiGenerateUiState({
				unavailableOnLocalhost: false,
				aiConfigured: true,
				aiBusy: false,
			})
		).toEqual({
			showFieldGenerate: true,
			primaryDisabled: false,
			primaryLabelKey: 'generate',
			primaryAction: 'generate',
		});
	});

	it('when not configured: shows field generate off path and configure primary', () => {
		expect(
			resolveModulaAiGenerateUiState({
				unavailableOnLocalhost: false,
				aiConfigured: false,
				aiBusy: false,
			})
		).toEqual({
			showFieldGenerate: true,
			primaryDisabled: false,
			primaryLabelKey: 'configure',
			primaryAction: 'configure',
		});
	});

	it('when busy and available: primary disabled with generating label', () => {
		expect(
			resolveModulaAiGenerateUiState({
				unavailableOnLocalhost: false,
				aiConfigured: true,
				aiBusy: true,
			})
		).toEqual({
			showFieldGenerate: true,
			primaryDisabled: true,
			primaryLabelKey: 'generating',
			primaryAction: 'generate',
		});
	});

	it('localhost unavailable wins over busy and configured', () => {
		expect(
			resolveModulaAiGenerateUiState({
				unavailableOnLocalhost: true,
				aiConfigured: true,
				aiBusy: true,
			}).primaryLabelKey
		).toBe('unavailable_localhost');
	});
});
