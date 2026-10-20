import { createContext, useContext, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { UpsellDialog } from 'admin-ui';
import { AdminUiScope } from 'editor-shell';

const LiteUpsellContext = createContext(null);

/**
 * @typedef {import('../logic/liteUpsell').LiteUpsell} LiteUpsell
 */

/**
 * The takeover's small Lite upsell dialog: a locked row's PRO pill or a
 * locked option opens it with that setting's upsell. Outside the takeover
 * (the metabox editor) there is no provider, and the controls keep their
 * inline upsells.
 *
 * @param {Object}                    props
 * @param {import('react').ReactNode} props.children
 */
export function LiteUpsellProvider({ children }) {
	const [upsell, setUpsell] = useState(/** @type {LiteUpsell|null} */ (null));
	// The state setter is stable, so consumers do not re-render on open.
	return (
		<LiteUpsellContext.Provider value={setUpsell}>
			{children}
			<AdminUiScope>
				<UpsellDialog
					open={upsell !== null}
					title={
						upsell?.title ||
						__('This is a PRO feature', 'modula-best-grid-gallery')
					}
					message={upsell?.message || ''}
					ctaLabel={upsell?.ctaLabel || ''}
					ctaHref={upsell?.href || ''}
					onClose={() => setUpsell(null)}
				/>
			</AdminUiScope>
		</LiteUpsellContext.Provider>
	);
}

/**
 * @return {((upsell: LiteUpsell) => void)|null} Opens the upsell dialog; null outside the takeover.
 */
export function useOpenLiteUpsell() {
	return useContext(LiteUpsellContext);
}
