import { PlanBadge, SettingsCard } from 'admin-ui';
import SettingsForm from '../SettingsForm';
import { ImageLicensingCard } from '../cards/ImageLicensingCard';
import { planLabel } from './plan';

/**
 * Cards rebuilt with admin-ui, by card id. Each section ticket adds its
 * rows; every other card keeps the legacy field components.
 */
const REBUILT_CARDS = {
	image_licensing: ImageLicensingCard,
};

/**
 * A card not rebuilt yet: the old settings form inside the new card frame.
 *
 * @param {Object} props
 * @param {Object} props.card Projected settings card.
 */
function LegacyCard({ card }) {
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

/**
 * The cards of one settings section.
 *
 * @param {Object} props
 * @param {Object} props.section Projected settings section.
 */
export function SectionCards({ section }) {
	return section.cards.map((card) => {
		const Card = Object.hasOwn(REBUILT_CARDS, card.id)
			? REBUILT_CARDS[card.id]
			: LegacyCard;

		// Card ids are subtab keys, unique within their main tab.
		return <Card key={`${card.tab}:${card.id}`} card={card} />;
	});
}
