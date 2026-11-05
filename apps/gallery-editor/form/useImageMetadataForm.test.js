/*
 * Seam: the item panel's first WP media hydration keeps title, caption and alt
 * typed before `GET /wp/v2/media/{id}` answers (caption-media-hydration-reset 01).
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import apiFetch from '@wordpress/api-fetch';
import { useImageMetadataForm } from './useImageMetadataForm';

jest.mock('@wordpress/api-fetch', () => jest.fn());
window.IS_REACT_ACT_ENVIRONMENT = true;

const ATTACHMENT_ID = 42;

/**
 * Open the panel for `row` while the media request is held, or with the
 * attachment already in the query cache (a reopened panel).
 *
 * @param {Object}      row           Gallery row.
 * @param {Object|null} [cachedMedia] Media REST object already cached.
 * @return {{ form: Object, answerMedia: function(Object): Promise<void>, close: function(): void }} Panel handle.
 */
function openPanel(row, cachedMedia = null) {
	let answer = null;
	apiFetch.mockImplementation(
		() =>
			new Promise((resolve) => {
				answer = resolve;
			})
	);
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	if (cachedMedia) {
		queryClient.setQueryData(['wp', 'v2', 'media', ATTACHMENT_ID], {
			id: ATTACHMENT_ID,
			...cachedMedia,
		});
	}
	const handle = { form: null };
	function Probe() {
		handle.form = useImageMetadataForm(true, 0, row, ATTACHMENT_ID).form;
		return null;
	}
	const root = createRoot(document.createElement('div'));
	act(() => {
		root.render(
			createElement(
				QueryClientProvider,
				{ client: queryClient },
				createElement(Probe)
			)
		);
	});
	handle.answerMedia = async (media) => {
		await act(async () => {
			answer({ id: ATTACHMENT_ID, ...media });
			// React Query notifies observers on a timeout, not a microtask.
			await new Promise((resolve) => setTimeout(resolve, 10));
		});
	};
	handle.close = () => {
		act(() => {
			root.unmount();
		});
		queryClient.clear();
	};
	return handle;
}

/**
 * @param {Object} form  TanStack form.
 * @param {string} name  Field.
 * @param {string} value Typed text.
 */
function type(form, name, value) {
	act(() => {
		form.setFieldValue(name, value);
	});
}

describe('item panel first media hydration', () => {
	const row = { id: ATTACHMENT_ID, title: '', alt: '', description: '' };
	const media = {
		title: { rendered: 'Library title' },
		alt_text: '',
		caption: { rendered: 'Library caption' },
	};

	afterEach(() => {
		apiFetch.mockReset();
	});

	it('keeps a caption typed before the media response', async () => {
		const panel = openPanel(row);
		type(panel.form, 'description', '<em>Edited</em> caption');
		await panel.answerMedia(media);
		expect(panel.form.state.values.description).toBe(
			'<em>Edited</em> caption'
		);
		expect(panel.form.state.values.title).toBe('Library title');
		panel.close();
	});

	it('keeps a title typed before the media response', async () => {
		const panel = openPanel(row);
		type(panel.form, 'title', 'Typed title');
		await panel.answerMedia(media);
		expect(panel.form.state.values.title).toBe('Typed title');
		expect(panel.form.state.values.description).toBe('Library caption');
		panel.close();
	});

	it('keeps alt text typed before the media response', async () => {
		const panel = openPanel({ ...row, alt: undefined });
		type(panel.form, 'alt', 'Typed alt');
		await panel.answerMedia({ ...media, alt_text: 'Library alt' });
		expect(panel.form.state.values.alt).toBe('Typed alt');
		panel.close();
	});

	it('fills untouched fields from the media response', async () => {
		const panel = openPanel({ ...row, alt: undefined });
		await panel.answerMedia({ ...media, alt_text: 'Library alt' });
		expect(panel.form.state.values).toMatchObject({
			title: 'Library title',
			description: 'Library caption',
			alt: 'Library alt',
		});
		panel.close();
	});

	it('keeps the row settings when the media is already cached', () => {
		const panel = openPanel(
			{ ...row, alt: undefined, togglelightbox: '1', link: '/x' },
			{ ...media, alt_text: 'Library alt' }
		);
		expect(panel.form.state.values).toMatchObject({
			togglelightbox: '1',
			link: '/x',
			description: 'Library caption',
			alt: 'Library alt',
		});
		panel.close();
	});
});
