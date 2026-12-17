/**
 * A line of text the module shows in place of the gallery.
 *
 * @param {Object}  props          Props.
 * @param {Element} props.children Text.
 * @return {Element} Placeholder.
 */
export function Placeholder({ children }) {
	return <div className="modula-divi-module-placeholder">{children}</div>;
}
