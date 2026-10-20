import {
	PASSWORD_PROTECT,
	applyChange,
	changeFailedMessage,
	changeSucceededMessage,
	focusAfterChange,
	groupAction,
	passwordConfirmation,
	removesPasswords,
	switchChange,
} from './extensionChanges';

/**
 * An extension row as the extensions route returns it.
 *
 * @param {string}  slug
 * @param {boolean} available
 * @param {boolean} active
 * @return {Object} Row.
 */
function extension(slug, available, active) {
	return {
		slug,
		name: slug.replace('modula-', ''),
		description: '',
		available,
		active,
		settings: null,
	};
}

/**
 * A plan group as the extensions route returns it.
 *
 * @param {string}   plan
 * @param {boolean}  covered
 * @param {Object[]} extensions
 * @return {Object} Group.
 */
function group(plan, covered, extensions) {
	return {
		plan,
		label: plan.charAt(0).toUpperCase() + plan.slice(1),
		covered,
		upgrade_url: covered ? null : 'https://wp-modula.com/pricing',
		extensions,
	};
}

const starter = group('starter', true, [
	extension('modula-video', true, true),
	extension('modula-slideshow', true, false),
]);
const trio = group('trio', true, [
	extension('modula-speedup', true, true),
	extension(PASSWORD_PROTECT, true, true),
	extension('modula-albums', true, true),
]);
const business = group('business', false, [
	extension('modula-watermark', false, false),
	extension('modula-roles', false, false),
]);
const groups = [starter, trio, business];

describe('switchChange', () => {
	test('turning an extension on activates only it', () => {
		expect(switchChange(starter.extensions[1], true)).toEqual({
			scope: 'extension',
			owner: 'modula-slideshow',
			subject: 'slideshow',
			status: 'activate',
			slugs: ['modula-slideshow'],
		});
	});

	test('turning an extension off deactivates only it', () => {
		expect(switchChange(starter.extensions[0], false)).toMatchObject({
			status: 'deactivate',
			slugs: ['modula-video'],
		});
	});

	test('a locked extension makes no change', () => {
		expect(switchChange(business.extensions[0], true)).toBeNull();
	});

	test('asking for the current state makes no change', () => {
		expect(switchChange(starter.extensions[0], true)).toBeNull();
	});
});

describe('groupAction', () => {
	test('a group with an inactive extension offers Activate all for the inactive ones', () => {
		const action = groupAction(starter);

		expect(action.label).toBe('Activate all');
		expect(action.ariaLabel).toBe('Activate all Starter extensions');
		expect(action.change).toEqual({
			scope: 'group',
			owner: 'starter',
			subject: 'Starter',
			status: 'activate',
			slugs: ['modula-slideshow'],
		});
	});

	test('a group with every extension on offers Deactivate all', () => {
		const action = groupAction(trio);

		expect(action.label).toBe('Deactivate all');
		expect(action.ariaLabel).toBe('Deactivate all Trio extensions');
		expect(action.change).toMatchObject({
			status: 'deactivate',
			slugs: ['modula-speedup', PASSWORD_PROTECT, 'modula-albums'],
		});
	});

	test('Activate all skips extensions the site cannot use', () => {
		const partial = group('trio', true, [
			extension('modula-speedup', true, false),
			extension('modula-albums', false, false),
		]);

		expect(groupAction(partial).change.slugs).toEqual(['modula-speedup']);
	});

	test('a locked group has no action', () => {
		expect(groupAction(business)).toBeNull();
	});
});

describe('Password Protect', () => {
	test('deactivating it removes passwords', () => {
		expect(removesPasswords(groupAction(trio).change)).toBe(true);
		expect(removesPasswords(switchChange(trio.extensions[1], false))).toBe(
			true
		);
	});

	test('activating it or changing other extensions does not', () => {
		const off = extension(PASSWORD_PROTECT, true, false);

		expect(removesPasswords(switchChange(off, true))).toBe(false);
		expect(
			removesPasswords(switchChange(starter.extensions[0], false))
		).toBe(false);
	});

	test('the confirmation says how many galleries and albums lose it', () => {
		const change = switchChange(trio.extensions[1], false);

		expect(passwordConfirmation(change, 1).message).toBe(
			'This removes the password from 1 gallery or album.'
		);
		expect(passwordConfirmation(change, 12).message).toBe(
			'This removes the password from 12 galleries and albums.'
		);
	});

	test('the confirmation names what the admin asked for', () => {
		expect(
			passwordConfirmation(switchChange(trio.extensions[1], false), 2)
		).toMatchObject({
			title: 'Turn off password-protect?',
			confirmLabel: 'Turn off',
		});
		expect(passwordConfirmation(groupAction(trio).change, 2)).toMatchObject(
			{
				title: 'Deactivate all Trio extensions?',
				confirmLabel: 'Deactivate all',
			}
		);
	});
});

describe('messages', () => {
	test('success names the extension or the plan', () => {
		expect(
			changeSucceededMessage(switchChange(starter.extensions[1], true))
		).toBe('slideshow activated');
		expect(
			changeSucceededMessage(switchChange(starter.extensions[0], false))
		).toBe('video deactivated');
		expect(changeSucceededMessage(groupAction(starter).change)).toBe(
			'Starter extensions activated'
		);
		expect(changeSucceededMessage(groupAction(trio).change)).toBe(
			'Trio extensions deactivated'
		);
	});

	test('an unknown change is rejected', () => {
		const change = switchChange(starter.extensions[1], true);

		expect(() =>
			changeSucceededMessage({ ...change, status: 'toString' })
		).toThrow('toString');
		expect(() => changeFailedMessage({ ...change, scope: 'plan' })).toThrow(
			'plan'
		);
	});

	test('failure says nothing changed', () => {
		expect(
			changeFailedMessage(switchChange(starter.extensions[1], true))
		).toBe('slideshow could not be activated. Nothing changed.');
		expect(changeFailedMessage(groupAction(trio).change)).toBe(
			'Trio extensions could not be deactivated. Nothing changed.'
		);
	});
});

describe('applyChange', () => {
	test('sets the new state on the changed extensions only', () => {
		const next = applyChange(groups, groupAction(starter).change);

		expect(next[0].extensions.map((row) => row.active)).toEqual([
			true,
			true,
		]);
		expect(next[1]).toBe(trio);
		expect(groups[0].extensions[1].active).toBe(false);
	});
});

describe('focusAfterChange', () => {
	const activeOnly = [
		group('starter', true, [extension('modula-video', true, true)]),
		group('trio', true, [
			extension('modula-speedup', true, true),
			extension(PASSWORD_PROTECT, true, true),
		]),
	];

	test('under All the row stays, so focus stays', () => {
		expect(
			focusAfterChange(
				activeOnly,
				switchChange(activeOnly[0].extensions[0], false),
				'all'
			)
		).toBeNull();
	});

	test('a row the filter hides passes focus to the next switch, across groups', () => {
		expect(
			focusAfterChange(
				activeOnly,
				switchChange(activeOnly[0].extensions[0], false),
				'active'
			)
		).toEqual({ kind: 'switch', slug: 'modula-speedup' });
	});

	test('the last row passes focus to the previous switch', () => {
		expect(
			focusAfterChange(
				activeOnly,
				switchChange(activeOnly[1].extensions[1], false),
				'active'
			)
		).toEqual({ kind: 'switch', slug: 'modula-speedup' });
	});

	test('locked switches cannot take focus', () => {
		const inactiveOnly = [
			group('starter', true, [
				extension('modula-slideshow', true, false),
			]),
			group('business', false, [
				extension('modula-watermark', false, false),
			]),
		];

		expect(
			focusAfterChange(
				inactiveOnly,
				switchChange(inactiveOnly[0].extensions[0], true),
				'inactive'
			)
		).toEqual({ kind: 'filter' });
	});

	test('a row that stays in the filter keeps focus', () => {
		expect(
			focusAfterChange(
				[starter],
				switchChange(starter.extensions[1], true),
				'active'
			)
		).toBeNull();
	});

	test('a group action the filter hides passes focus to the filter', () => {
		expect(
			focusAfterChange(
				activeOnly,
				groupAction(activeOnly[1]).change,
				'active'
			)
		).toEqual({ kind: 'filter' });
	});
});
