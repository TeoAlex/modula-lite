import { AiAssistantsCard } from '../cards/ai-assistants/AiAssistantsCard';
import { AllGalleriesCard } from '../cards/AllGalleriesCard';
import { ConnectionsCard } from '../cards/ConnectionsCard';
import { DiagnosticsCard } from '../cards/DiagnosticsCard';
import { EmailCard } from '../cards/EmailCard';
import { ImageCompressionCard } from '../cards/ImageCompressionCard';
import { ImageLicensingCard } from '../cards/ImageLicensingCard';
import { MigrateCard } from '../cards/MigrateCard';
import { NewGalleriesCard } from '../cards/NewGalleriesCard';
import { RolesCard } from '../cards/RolesCard';
import { ShareByEmailCard } from '../cards/ShareByEmailCard';
import { SmartCaptionsCard } from '../cards/SmartCaptionsCard';
import { StandalonePagesCard } from '../cards/StandalonePagesCard';
import { WatermarkCard } from '../cards/WatermarkCard';
import { FieldsCard } from './FieldsCard';

/**
 * Cards with their own layout, by card id. Any other card (Pro's Image
 * Guardian, a card a filter adds) is drawn from its fields by FieldsCard.
 */
const CARDS = {
	standalone: StandalonePagesCard,
	shortcodes: AllGalleriesCard,
	image_licensing: ImageLicensingCard,
	new_galleries: NewGalleriesCard,
	compression: ImageCompressionCard,
	watermark: WatermarkCard,
	// Modula AI's subtab key.
	imageseo: SmartCaptionsCard,
	mcp_connections: AiAssistantsCard,
	roles: RolesCard,
	social_media: ConnectionsCard,
	image_proofing: EmailCard,
	migrate: MigrateCard,
	diagnostics: DiagnosticsCard,
};

/**
 * Design cards with no stored option yet (mockups on the release gate,
 * ticket 22), by the card id they follow.
 */
const MOCKUP_CARDS_AFTER = {
	image_licensing: ShareByEmailCard,
};

/**
 * The cards of one settings section.
 *
 * @param {Object} props
 * @param {Object} props.section Projected settings section.
 */
export function SectionCards({ section }) {
	return section.cards.flatMap((card) => {
		const Card = Object.hasOwn(CARDS, card.id)
			? CARDS[card.id]
			: FieldsCard;
		// Card ids are subtab keys, unique within their main tab.
		const key = `${card.tab}:${card.id}`;
		const cards = [<Card key={key} card={card} />];

		if (Object.hasOwn(MOCKUP_CARDS_AFTER, card.id)) {
			const Mockup = MOCKUP_CARDS_AFTER[card.id];
			cards.push(<Mockup key={`${key}:mockup`} />);
		}

		return cards;
	});
}
