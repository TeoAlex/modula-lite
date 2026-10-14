/**
 * Discovery nav: Unused / Duplicates, or locked Folders entitlement upsell.
 */

import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { foldersUpsell } from './foldersEntitlement';

export const DISCOVERY_VIEW_UNUSED = 'unused';
export const DISCOVERY_VIEW_DUPLICATES = 'duplicates';

/**
 * @param {Object}                                props              Props.
 * @param {unknown}                               props.folders      Host Folders entitlement.
 * @param {string}                                [props.upsellUrl]  Locked-state link.
 * @param {string}                                [props.activeView] Active discovery view.
 * @param {(view: 'unused'|'duplicates') => void} props.onSelect     Select a discovery view.
 * @return {JSX.Element} Discovery section.
 */
export default function DiscoveryPanel({
	folders = false,
	upsellUrl = '',
	activeView = '',
	onSelect,
}) {
	const upsell = foldersUpsell({ folders, upsellUrl });

	if (upsell.locked) {
		return (
			<section className="wpchill-folders-discovery wpchill-folders-discovery--locked">
				<h2>{__('Discovery', 'wpchill-folders')}</h2>
				<p>
					{__(
						'Unused and duplicate file discovery are locked.',
						'wpchill-folders'
					)}
				</p>
				{upsell.href ? (
					<Button
						variant="secondary"
						href={upsell.href}
						target="_blank"
					>
						{__('Learn more', 'wpchill-folders')}
					</Button>
				) : null}
			</section>
		);
	}

	return (
		<section className="wpchill-folders-discovery">
			<h2>{__('Discovery', 'wpchill-folders')}</h2>
			<ul>
				<li>
					<button
						type="button"
						className={
							activeView === DISCOVERY_VIEW_UNUSED
								? 'is-active'
								: undefined
						}
						onClick={() => onSelect(DISCOVERY_VIEW_UNUSED)}
					>
						{__('Unused', 'wpchill-folders')}
					</button>
				</li>
				<li>
					<button
						type="button"
						className={
							activeView === DISCOVERY_VIEW_DUPLICATES
								? 'is-active'
								: undefined
						}
						onClick={() => onSelect(DISCOVERY_VIEW_DUPLICATES)}
					>
						{__('Duplicates', 'wpchill-folders')}
					</button>
				</li>
			</ul>
		</section>
	);
}
