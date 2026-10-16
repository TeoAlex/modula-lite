import { PlanBadge, SettingsCard } from 'admin-ui';
import SettingsForm from '../SettingsForm';
import { planLabel } from './plan';

/**
 * A card not rebuilt yet: the old settings form inside the new card frame.
 * Rebuilt cards also fall back to it when the settings class sends a config
 * they do not recognise.
 *
 * @param {Object} props
 * @param {Object} props.card Projected settings card.
 */
export function LegacyCard({ card }) {
	return (
		<SettingsCard
			title={card.label}
			badge={
				card.badge ? <PlanBadge plan={planLabel(card.badge)} /> : null
			}
			className="modula-settings-legacy-card"
		>
			<div className="modula-settings-legacy-card__body">
				<SettingsForm
					config={card.config}
					locked={card.locked}
					badge={card.badge || ''}
					saves={card.saves}
				/>
			</div>
		</SettingsCard>
	);
}
