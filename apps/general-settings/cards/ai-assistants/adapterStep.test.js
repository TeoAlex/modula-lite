import { adapterStep } from './adapterStep';

const status = (overrides) => ({
	adapter: 'missing',
	can_install: true,
	can_activate: true,
	...overrides,
});

describe('adapterStep', () => {
	it('is ready once the adapter is active', () => {
		expect(adapterStep(status({ adapter: 'active' }))).toBe('ready');
	});

	it('reports a WordPress version too old for the adapter', () => {
		expect(adapterStep(status({ adapter: 'unsupported-wp' }))).toBe(
			'unsupported-wp'
		);
	});

	it('reports an adapter too old for Modula, whatever the account may do', () => {
		expect(adapterStep(status({ adapter: 'too-old' }))).toBe('too-old');
		expect(
			adapterStep(
				status({
					adapter: 'too-old',
					can_install: false,
					can_activate: false,
				})
			)
		).toBe('too-old');
	});

	it('offers to install a missing adapter to an account that may install and activate', () => {
		expect(adapterStep(status())).toBe('install');
	});

	it('asks for help with a missing adapter the account cannot install', () => {
		expect(adapterStep(status({ can_install: false }))).toBe('manual');
		expect(adapterStep(status({ can_activate: false }))).toBe('manual');
	});

	it('offers to activate an installed adapter', () => {
		expect(
			adapterStep(status({ adapter: 'inactive', can_install: false }))
		).toBe('activate');
	});

	it('asks for help with an installed adapter the account cannot activate', () => {
		expect(
			adapterStep(status({ adapter: 'inactive', can_activate: false }))
		).toBe('manual');
	});
});
