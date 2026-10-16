import { LockedCard, SettingsCard } from 'admin-ui';
import { planLabel, upgradeUrl } from './plan';

/**
 * The frame of a rebuilt card: a LockedCard (plan badge, disabled controls,
 * Upgrade) when the card is locked, else a SettingsCard.
 *
 * @param {Object}                    props
 * @param {Object}                    props.card     Projected settings card.
 * @param {import('react').ReactNode} props.title    Design title of the card.
 * @param {import('react').ReactNode} [props.note]   Help text under the card.
 * @param {import('react').ReactNode} props.children Card rows.
 */
export function CardFrame({ card, title, note = null, children }) {
	if (card.locked) {
		return (
			<LockedCard
				title={title}
				plan={planLabel(card.badge)}
				upgradeHref={upgradeUrl(card.id)}
				note={note}
			>
				{children}
			</LockedCard>
		);
	}

	return (
		<SettingsCard title={title} note={note}>
			{children}
		</SettingsCard>
	);
}
