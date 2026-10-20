/**
 * Lite upsell in the settings panel (canvas "5 · Editor – Lite"): a locked
 * section's mini card (why, then the call to action) or a locked rail tab's
 * card (PRO pill, heading, why, call to action). The copy and link come from
 * the setting's schema upsell (`resolveLiteUpsell`).
 */
import { __ } from '@wordpress/i18n';
import { Button, PlanBadge } from 'admin-ui';
import { AdminUiScope } from 'editor-shell';

/**
 * @param {Object}                                      props
 * @param {import('../../logic/liteUpsell').LiteUpsell} props.upsell
 * @param {'section'|'tab'}                             props.variant
 * @param {string}                                      [props.title]   Tab card heading when the upsell has none.
 */
export default function LiteUpsellCard({ upsell, variant, title = '' }) {
	const heading = upsell.title || title;
	const isTab = variant === 'tab';

	return (
		<AdminUiScope>
			<div className={`modula-lite-upsell is-${variant}`}>
				{isTab ? (
					<>
						<span className="modula-lite-upsell__badge">
							<PlanBadge
								tone="outline"
								lock
								plan={__('PRO', 'modula-best-grid-gallery')}
							/>
						</span>
						{heading ? (
							<h3 className="modula-lite-upsell__title">
								{heading}
							</h3>
						) : null}
					</>
				) : null}
				<p className="modula-lite-upsell__message">{upsell.message}</p>
				<Button
					variant="primary"
					href={upsell.href}
					target="_blank"
					rel="noopener noreferrer"
					className="modula-lite-upsell__cta"
				>
					{upsell.ctaLabel}
					<span className="modula-admin-sr-only">
						{__('(opens in a new tab)', 'modula-best-grid-gallery')}
					</span>
				</Button>
			</div>
		</AdminUiScope>
	);
}
