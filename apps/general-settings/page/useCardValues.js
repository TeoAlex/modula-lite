import { useMemo } from '@wordpress/element';
import useStateContext from '../context/useStateContext';
import { recordEdit } from '../context/actions';
import {
	cardDefaultValues,
	editedOption,
	withPendingValues,
} from '../model/settingsPageModel';

/**
 * A rebuilt card's values (stored, with pending edits on top) and a setter
 * that records the whole option for each change.
 *
 * Fields are named as in the card config: inside the card's option
 * (`gallery.slug`), or, for cards without an option, by option name
 * (`mas_gallery_link`). `values` follows the same naming: the option's
 * value for cards with an option, else values by option name.
 *
 * @param {Object} card Projected settings card.
 * @return {{ values: Object, setValue: Function }} Values and setter (name, value).
 */
export function useCardValues(card) {
	const { state, dispatch } = useStateContext();
	const { option } = card.config;
	const stored = useMemo(() => cardDefaultValues(card.config), [card.config]);
	const values = withPendingValues(stored, state.options);

	const setValue = (name, value) => {
		// Without a card option, the field's first name part is the option.
		const [key, ...path] = option ? [option, name] : name.split('.');
		if (0 === path.length) {
			dispatch(recordEdit(key, value));
			return;
		}
		const whole = editedOption(
			stored[key] ?? {},
			state.options,
			key,
			path.join('.'),
			value
		);
		dispatch(recordEdit(key, whole));
	};

	return { values: option ? (values[option] ?? {}) : values, setValue };
}
