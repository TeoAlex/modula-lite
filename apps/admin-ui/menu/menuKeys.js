/**
 * The menu item a key moves focus to (WAI-ARIA menu pattern): arrows wrap,
 * Home and End go to the ends. With no item focused, Down starts at the
 * first item and Up at the last.
 *
 * @param {string} key   `KeyboardEvent.key`.
 * @param {number} index Focused item, or -1.
 * @param {number} count Number of items.
 * @return {number|null} The next index, or null when the key does not move focus.
 */
export function menuIndexForKey(key, index, count) {
	if (count < 1) {
		return null;
	}

	switch (key) {
		case 'ArrowDown':
			return (index + 1) % count;
		case 'ArrowUp':
			return index < 0 ? count - 1 : (index - 1 + count) % count;
		case 'Home':
			return 0;
		case 'End':
			return count - 1;
		default:
			return null;
	}
}
