import { createRoot } from '@wordpress/element';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import GettingStartedPage from './GettingStartedPage';
import './index.scss';

document.addEventListener('DOMContentLoaded', () => {
	const container = document.getElementById('modula-getting-started');

	if (!container) {
		return;
	}

	// The header bell loads its notifications with React Query.
	createRoot(container).render(
		<QueryClientProvider client={new QueryClient()}>
			<GettingStartedPage />
		</QueryClientProvider>
	);
});
