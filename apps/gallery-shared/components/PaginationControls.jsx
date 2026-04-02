/**
 * Modula Gallery - PaginationControls
 * Page mode: prev/next + page numbers. Infinite-scroll: sentinel + IntersectionObserver.
 *
 * @package
 */

import { useRef, useEffect } from '@wordpress/element';
import { useSelector } from 'react-redux';
import { useGalleryActions } from '../hooks/useGalleryActions';

export default function PaginationControls() {
	const pagination = useSelector((state) => state.pagination);
	const { goToPage, loadMore } = useGalleryActions();
	const sentinelRef = useRef(null);

	useEffect(() => {
		if (
			pagination.mode !== 'infinite-scroll' ||
			pagination.loading ||
			!pagination.hasMore ||
			!sentinelRef.current
		) {
			return;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries[0]?.isIntersecting) {
					loadMore();
				}
			},
			{ rootMargin: '100px', threshold: 0.1 }
		);
		observer.observe(sentinelRef.current);
		return () => observer.disconnect();
	}, [pagination.mode, pagination.loading, pagination.hasMore, loadMore]);

	if (pagination.mode === 'infinite-scroll') {
		return (
			<>
				{pagination.loading && (
					<div
						className="modula-pagination-loading"
						aria-hidden="true"
					>
						Loading…
					</div>
				)}
				{pagination.hasMore && (
					<div
						ref={sentinelRef}
						className="modula-infinite-scroll-trigger"
						aria-hidden="true"
					/>
				)}
			</>
		);
	}

	const { currentPage, totalPages } = pagination;
	const pages = [];
	for (let p = 1; p <= Math.min(totalPages, 10); p++) {
		pages.push(p);
	}

	return (
		<nav
			className="modula-pagination"
			aria-label="Gallery pagination"
			role="navigation"
		>
			<button
				type="button"
				disabled={currentPage <= 1 || pagination.loading}
				onClick={() => goToPage(currentPage - 1)}
				aria-label="Previous page"
			>
				Previous
			</button>
			{pages.map((p) => (
				<button
					key={p}
					type="button"
					className={p === currentPage ? 'active' : ''}
					disabled={pagination.loading}
					onClick={() => goToPage(p)}
					aria-label={`Page ${p}`}
					aria-current={p === currentPage ? 'page' : undefined}
				>
					{p}
				</button>
			))}
			<button
				type="button"
				disabled={currentPage >= totalPages || pagination.loading}
				onClick={() => goToPage(currentPage + 1)}
				aria-label="Next page"
			>
				Next
			</button>
		</nav>
	);
}
