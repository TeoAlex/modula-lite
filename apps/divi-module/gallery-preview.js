import { useEffect, useRef, useState } from 'react';
import { select } from '@wordpress/data';
import { __ } from '@wordpress/i18n';
import { fetch as diviFetch } from '@divi/rest';

import { Placeholder } from './placeholder';

const ROUTE = '/modula/v2/builder-preview';

/**
 * The route's message for a failed request, or a generic one. Divi's fetch rejects with the
 * Response when the status is not OK.
 *
 * @param {*} error Rejection of Divi's fetch.
 * @return {Promise<string>} Message to show.
 */
async function failureMessage(error) {
	const fallback = __('Could not load gallery.', 'modula-best-grid-gallery');
	if ('function' !== typeof error?.json) {
		return fallback;
	}
	// A body that is not JSON (a PHP fatal, a proxy page) gets the generic message.
	const body = await error.json().catch(() => null);
	return 'string' === typeof body?.message && '' !== body.message
		? body.message
		: fallback;
}

/**
 * The Builder preview of one gallery: its visitor HTML and per-gallery CSS from the Builder
 * preview route, started by the shared Builder preview script. Mount it with `key={galleryId}`
 * so a new gallery starts from the loading state.
 *
 * @param {Object} props           Props.
 * @param {string} props.galleryId Chosen gallery ID.
 * @return {Element} Preview.
 */
export function GalleryPreview({ galleryId }) {
	const containerRef = useRef(null);
	const [preview, setPreview] = useState({ status: 'loading' });

	useEffect(() => {
		const controller = new AbortController();
		diviFetch({
			restRoute: ROUTE,
			method: 'GET',
			data: {
				gallery: galleryId,
				post: select('divi/settings').getSetting(['currentPage', 'id']),
			},
			signal: controller.signal,
		})
			.then((body) => {
				setPreview({
					status: 'ready',
					html: String(body?.html ?? ''),
					css: String(body?.css ?? ''),
				});
			})
			.catch(async (error) => {
				if (controller.signal.aborted) {
					return;
				}
				const message = await failureMessage(error);
				if (!controller.signal.aborted) {
					setPreview({ status: 'failed', message });
				}
			});
		return () => controller.abort();
	}, [galleryId]);

	useEffect(() => {
		const container = containerRef.current;
		const builderPreview = window.ModulaBuilderPreview;
		if ('ready' !== preview.status || !container || !builderPreview) {
			return undefined;
		}
		builderPreview.init(container);
		return () => builderPreview.destroy(container);
	}, [preview]);

	if ('failed' === preview.status) {
		return <Placeholder>{preview.message}</Placeholder>;
	}
	if ('loading' === preview.status) {
		return (
			<Placeholder>
				{__('Loading gallery…', 'modula-best-grid-gallery')}
			</Placeholder>
		);
	}
	return (
		<div className="modula-divi-module-preview">
			{'' !== preview.css && <style>{preview.css}</style>}
			<div
				ref={containerRef}
				dangerouslySetInnerHTML={{ __html: preview.html }}
			/>
		</div>
	);
}
