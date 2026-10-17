/*
 * The DOM decodes entities in server copy, as in wp-admin. A plain block
 * comment: Jest reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */
import { debugLogForm, hybridMigration, logFileStatus } from './diagnostics';

/**
 * The Diagnostics subtab config as the settings class sends it
 * (`Modula_Settings::get_diagnostics()`).
 *
 * @param {Object} log Overrides of the log status.
 * @return {Object} Card config.
 */
function diagnosticsConfig(log = {}) {
	return {
		option: 'modula_debug_log',
		log: {
			active: false,
			has_file: false,
			size_label: '',
			expires_label: '',
			ttl_days: 7,
			...log,
		},
		fields: [
			{
				type: 'paragraph',
				name: 'modula_debug_log_intro',
				label: 'Modula Debug Log',
			},
			{
				type: 'toggle',
				name: 'enabled',
				label: 'Record errors for support',
				default: true === log.active,
			},
			{
				type: 'paragraph',
				name: 'modula_debug_log_status',
				label: 'Status',
			},
			{
				type: 'button',
				name: 'modula_debug_log_download',
				text: 'Download log',
				api: {
					path: '/modula-best-grid-gallery/v1/debug-log/download',
					method: 'GET',
					download: true,
				},
			},
			{
				type: 'button',
				name: 'modula_debug_log_clear',
				text: 'Clear log',
				api: {
					path: '/modula-best-grid-gallery/v1/debug-log',
					method: 'POST',
					data: { action: 'clear' },
				},
			},
		],
	};
}

describe('debugLogForm', () => {
	it('reads the log status, the toggle and both routes', () => {
		const form = debugLogForm(
			diagnosticsConfig({
				active: true,
				has_file: true,
				size_label: '12 KB',
				expires_label: 'October 24, 2026 3:00 pm',
			})
		);

		expect(form).toEqual({
			toggleName: 'enabled',
			toggleLabel: 'Record errors for support',
			log: {
				isActive: true,
				hasFile: true,
				size: '12 KB',
				expires: 'October 24, 2026 3:00 pm',
				ttlDays: 7,
			},
			download: {
				path: '/modula-best-grid-gallery/v1/debug-log/download',
				method: 'GET',
				data: {},
			},
			clear: {
				path: '/modula-best-grid-gallery/v1/debug-log',
				method: 'POST',
				data: { action: 'clear' },
			},
		});
	});

	it('is null for a config without the log status or a route', () => {
		const { log, ...withoutLog } = diagnosticsConfig();
		const withoutClear = diagnosticsConfig();
		withoutClear.fields = withoutClear.fields.filter(
			(field) => 'modula_debug_log_clear' !== field.name
		);

		expect(log).toBeDefined();
		expect(debugLogForm(withoutLog)).toBeNull();
		expect(debugLogForm(withoutClear)).toBeNull();
		expect(debugLogForm({ fields: [] })).toBeNull();
		// The status line states the window, so it must be a real one.
		expect(debugLogForm(diagnosticsConfig({ ttl_days: 0 }))).toBeNull();
		expect(
			debugLogForm(diagnosticsConfig({ ttl_days: undefined }))
		).toBeNull();
	});
});

describe('logFileStatus', () => {
	const formWith = (log) => debugLogForm(diagnosticsConfig(log));

	it('gives the auto-off window while logging is turned on but not saved', () => {
		expect(logFileStatus(formWith({}).log, true)).toEqual({
			isShown: true,
			text: 'Turns itself off after 7 days.',
		});
		expect(logFileStatus(formWith({ ttl_days: 1 }).log, true).text).toBe(
			'Turns itself off after 1 day.'
		);
	});

	it('gives the end of the window and the size while logging is on', () => {
		const expiresLabel = 'October 24, 2026 3:00 pm';

		expect(
			logFileStatus(
				formWith({
					active: true,
					expires_label: expiresLabel,
					has_file: true,
					size_label: '12 KB',
				}).log,
				true
			).text
		).toBe(
			'Turns itself off on October 24, 2026 3:00 pm. Log size: 12 KB.'
		);
		expect(
			logFileStatus(
				formWith({ active: true, expires_label: expiresLabel }).log,
				true
			).text
		).toBe(
			'Turns itself off on October 24, 2026 3:00 pm. Nothing recorded yet.'
		);
	});

	it('shows a kept log while logging is off, and nothing without one', () => {
		expect(
			logFileStatus(
				formWith({ has_file: true, size_label: '3 KB' }).log,
				false
			)
		).toEqual({ isShown: true, text: 'Logging is off. Log size: 3 KB.' });
		expect(logFileStatus(formWith({}).log, false)).toEqual({
			isShown: false,
			text: '',
		});
	});
});

describe('hybridMigration', () => {
	/**
	 * The Diagnostics config with the Custom URL hybrid migration's fields
	 * prepended, as `filter_diagnostics_tab()` sends them (HTML-escaped).
	 *
	 * @return {Object} Card config.
	 */
	function withHybridFields() {
		const config = diagnosticsConfig();
		config.fields = [
			{
				type: 'paragraph',
				name: 'modula_custom_url_hybrid_intro',
				label: 'Custom URL tile links',
				description:
					'Beta galleries that still use &quot;Open in lightbox&quot;.',
			},
			{
				type: 'paragraph',
				name: 'modula_custom_url_hybrid_status',
				label: 'Eligible galleries',
				description: '3 Beta galleries can be switched.',
			},
			{
				type: 'button',
				name: 'modula_custom_url_hybrid_fix',
				text: 'Fix Custom URL links',
				loadingText: 'Fixing…',
				successMessage:
					'Eligible galleries updated to hybrid Image click.',
				errorMessage: 'Could not migrate Custom URL galleries.',
				reload: true,
				api: {
					path: '/modula-best-grid-gallery/v1/custom-url-hybrid-migrate',
					method: 'POST',
					data: {},
				},
			},
			...config.fields,
		];

		return config;
	}

	it('reads the intro, the status and the fix action, decoded', () => {
		expect(hybridMigration(withHybridFields())).toEqual({
			title: 'Custom URL tile links',
			intro: 'Beta galleries that still use "Open in lightbox".',
			status: '3 Beta galleries can be switched.',
			fix: {
				label: 'Fix Custom URL links',
				busyLabel: 'Fixing…',
				doneMessage:
					'Eligible galleries updated to hybrid Image click.',
				failedMessage: 'Could not migrate Custom URL galleries.',
				route: {
					path: '/modula-best-grid-gallery/v1/custom-url-hybrid-migrate',
					method: 'POST',
					data: {},
				},
			},
		});
	});

	it('is null when no gallery is eligible (the fields are not sent)', () => {
		expect(hybridMigration(diagnosticsConfig())).toBeNull();
	});

	it('does not change the Debug log form', () => {
		expect(debugLogForm(withHybridFields())).toEqual(
			debugLogForm(diagnosticsConfig())
		);
	});
});
