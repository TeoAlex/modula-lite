import { __ } from '@wordpress/i18n';
import {
	AdminPage,
	AdminUiRoot,
	NotificationsBell,
	PageHeader,
	PageTabs,
	WPCHILL_NOTIFICATIONS_ROUTE,
} from 'admin-ui';
import { gettingStartedData, notificationsIcon } from './page/pageData';
import { ResourceCards } from './page/ResourceCards';
import { UseCases } from './page/UseCases';
import { HelpCard } from './page/HelpCard';

/**
 * Modula › Getting Started: where to begin, the common use cases and where to
 * get help.
 */
export default function GettingStartedPage() {
	const { links, useCases } = gettingStartedData();
	const header = (
		<PageHeader title={__('Getting Started', 'modula-best-grid-gallery')}>
			<NotificationsBell
				iconSrc={notificationsIcon()}
				route={WPCHILL_NOTIFICATIONS_ROUTE}
			/>
		</PageHeader>
	);

	return (
		<AdminUiRoot className="modula-getting-started-page">
			<AdminPage
				header={header}
				tabs={<PageTabs current="getting-started" />}
				title={__(
					'Thank you for choosing Modula.',
					'modula-best-grid-gallery'
				)}
			>
				<p className="modula-getting-started-intro">
					{__(
						'Here are some valuable resources to help you begin with our plugin.',
						'modula-best-grid-gallery'
					)}
				</p>
				<ResourceCards links={links} />
				<UseCases useCases={useCases} />
				<HelpCard links={links} />
			</AdminPage>
		</AdminUiRoot>
	);
}
