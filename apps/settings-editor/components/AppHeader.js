/**
 * Compact header: avoids duplicating the metabox title.
 */

import { __ } from '@wordpress/i18n';
import { Flex, FlexBlock, FlexItem } from '@wordpress/components';

export default function AppHeader({ galleryId }) {
	return (
		<div className="modula-settings-editor__intro">
			<Flex align="center" justify="space-between" gap={3} wrap>
				<FlexBlock>
					<p className="modula-settings-editor__lede">
						{__(
							'Settings load from the REST API. Prefer classic tabs below until migration is complete.',
							'modula-best-grid-gallery'
						)}
					</p>
				</FlexBlock>
				<FlexItem>
					<span
						className="modula-settings-editor__id-pill"
						aria-label={__(
							'Gallery post ID',
							'modula-best-grid-gallery'
						)}
					>
						{__('ID', 'modula-best-grid-gallery')}{' '}
						<strong>{galleryId}</strong>
					</span>
				</FlexItem>
			</Flex>
		</div>
	);
}
