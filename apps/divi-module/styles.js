import { CssStyle, StyleContainer } from '@divi/module';

/**
 * The module's styles in the Visual Builder: its visibility and custom CSS, as the front-end render
 * gives them to Divi (Modula_Divi5_Gallery_Module::module_styles()).
 *
 * @param {Object}  props            Divi styles component props.
 * @param {Object}  props.attrs      Module attributes.
 * @param {Object}  props.elements   Divi module elements.
 * @param {Object}  props.settings   Module settings.
 * @param {string}  props.orderClass The module's order class selector.
 * @param {string}  props.mode       Style mode.
 * @param {string}  props.state      Style state.
 * @param {boolean} props.noStyleTag Whether to print without a style tag.
 * @return {Element} Styles.
 */
export function ModuleStyles({
	attrs,
	elements,
	settings,
	orderClass,
	mode,
	state,
	noStyleTag,
}) {
	return (
		<StyleContainer mode={mode} state={state} noStyleTag={noStyleTag}>
			{elements.style({
				attrName: 'module',
				styleProps: {
					disabledOn: {
						disabledModuleVisibility:
							settings?.disabledModuleVisibility,
					},
				},
			})}
			<CssStyle selector={orderClass} attr={attrs.css} />
		</StyleContainer>
	);
}
