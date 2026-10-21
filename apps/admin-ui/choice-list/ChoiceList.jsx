import { CheckIcon } from '../icons/icons';

/**
 * @typedef {Object} ChoiceListOption
 * @property {string}                    value      Reported to `onChange`.
 * @property {string}                    label      Row text and name.
 * @property {import('react').ReactNode} [badge]    After the label, e.g. a PlanBadge (without `onClick`).
 * @property {boolean}                   [disabled] Turns this row off.
 */

/**
 * One-of-several choice drawn as a list of full-width rows (the editor's
 * Sort by). Like Segmented and PresetTiles, each row is a pressed button, so
 * name the group with `aria-label` or `aria-labelledby`; the chosen row
 * shows the ink check. Rows line up with the card's SettingsRows through
 * `--modula-admin-row-padding-x`.
 *
 * @param {Object}             props
 * @param {ChoiceListOption[]} props.options
 * @param {string}             props.value
 * @param {Function}           props.onChange    Receives the row value.
 * @param {boolean}            [props.disabled]
 * @param {string}             [props.className]
 */
export function ChoiceList({
	options = [],
	value,
	onChange,
	disabled = false,
	className = '',
	...rest
}) {
	return (
		<div
			className={['modula-admin-choice-list', className]
				.filter(Boolean)
				.join(' ')}
			role="group"
			{...rest}
		>
			{options.map((option) => {
				const optionValue = String(option.value);
				const isActive = String(value) === optionValue;

				return (
					<button
						key={optionValue}
						type="button"
						className={
							isActive
								? 'modula-admin-choice-list__option is-active'
								: 'modula-admin-choice-list__option'
						}
						aria-pressed={isActive}
						disabled={disabled || option.disabled === true}
						onClick={() => onChange?.(optionValue)}
					>
						<span className="modula-admin-choice-list__label">
							{option.label}
						</span>
						{option.badge ?? null}
						<span
							className="modula-admin-choice-list__check"
							aria-hidden="true"
						>
							{isActive ? <CheckIcon /> : null}
						</span>
					</button>
				);
			})}
		</div>
	);
}
