/**
 * Modula Gallery - React entry
 * Bootstrap: DOM JSON (default) or REST (data-modula-bootstrap="rest" / window.modulaGallery.bootstrap).
 *
 * @package
 */
import './index.scss';
import { __ } from '@wordpress/i18n';
import { createRoot } from '@wordpress/element';
import { Provider } from 'react-redux';
import {
	loadGalleryData,
	createDefaultData,
} from 'gallery-shared/utils/data-loader';
import { buildPreloadedState } from 'gallery-shared/utils/preloadState';
import { createGalleryStore } from 'gallery-shared/store';
import Gallery from 'gallery-shared/components/Gallery';
import { fetchGalleryBootstrap } from 'gallery-shared/utils/fetchGalleryBootstrap';
import {
	getBootstrapMode,
	parseGalleryPostId,
} from 'gallery-shared/utils/galleryBootstrapContext';

const galleryRoots = new Map();

function mountGalleryInstance(element, galleryData) {
	const preloadedState = buildPreloadedState(galleryData, element);
	const store = createGalleryStore(preloadedState);
	const root = createRoot(element);
	root.render(
		<Provider store={store}>
			<Gallery />
		</Provider>
	);

	const instanceKey =
		element.id ||
		`modula-${Date.now()}-${Math.random().toString(36).slice(2)}`;
	galleryRoots.set(instanceKey, { root, store });
	element.dataset.modulaInstanceId = instanceKey;
	element._modulaRoot = root;
	element._modulaStore = store;
	element.classList.add('modula-gallery-initialized');
}

async function initGalleries() {
	const elements = document.querySelectorAll(
		'.modula.modula-gallery:not(.modula-gallery-initialized)'
	);

	for (const element of elements) {
		if (element.classList.contains('modula-gallery-initialized')) {
			continue;
		}

		const mode = getBootstrapMode(element);
		let galleryData;

		if (mode === 'rest') {
			const postId = parseGalleryPostId(element);
			if (!postId) {
				console.warn(
					'Modula: data-modula-bootstrap="rest" needs id="modula-{id}" or numeric data-gallery-id.'
				);
				continue;
			}

			element.classList.add('modula-gallery--bootstrap-pending');
			const loading = document.createElement('div');
			loading.className = 'modula-gallery__bootstrap-loading';
			loading.setAttribute('role', 'status');
			loading.textContent = __(
				'Loading gallery…',
				'modula-best-grid-gallery'
			);
			element.appendChild(loading);

			try {
				const align =
					element.getAttribute('data-modula-align') ||
					(typeof window !== 'undefined'
						? window.modulaGallery?.align
						: '') ||
					'';
				galleryData = await fetchGalleryBootstrap(postId, {
					align: align || undefined,
				});
			} catch (err) {
				console.error('Modula: bootstrap fetch failed', err);
				loading.textContent = __(
					'Could not load gallery.',
					'modula-best-grid-gallery'
				);
				element.classList.remove('modula-gallery--bootstrap-pending');
				continue;
			}

			element.classList.remove('modula-gallery--bootstrap-pending');
			loading.remove();
		} else {
			galleryData =
				loadGalleryData(element) || createDefaultData(element);
		}

		mountGalleryInstance(element, galleryData);
	}

	if (elements.length > 0) {
		document.body.classList.add('modula-best-grid-gallery');
	}
}

function destroyGallery(identifier) {
	let galleryId = null;
	if (typeof identifier === 'string') {
		galleryId = identifier;
	} else if (identifier?.dataset?.modulaInstanceId) {
		galleryId = identifier.dataset.modulaInstanceId;
	}
	if (!galleryId) {
		return;
	}

	const entry = galleryRoots.get(galleryId);
	if (entry?.root) {
		entry.root.unmount();
		galleryRoots.delete(galleryId);
	}
	if (identifier instanceof HTMLElement) {
		identifier.classList.remove('modula-gallery-initialized');
		identifier.classList.remove('modula-gallery--bootstrap-pending');
		identifier.removeAttribute('data-modula-instance-id');
		delete identifier._modulaRoot;
		delete identifier._modulaStore;
	}
}

function getGalleryInstance(identifier) {
	const galleryId =
		typeof identifier === 'string'
			? identifier
			: identifier?.dataset?.modulaInstanceId;
	const entry = galleryId ? galleryRoots.get(galleryId) : null;
	return entry?.store ?? null;
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', () => {
		void initGalleries();
	});
} else {
	void initGalleries();
}

if (typeof window !== 'undefined') {
	window.ModulaGalleryInit = initGalleries;
	window.ModulaGalleryDestroy = destroyGallery;
	window.ModulaGalleryGetInstance = getGalleryInstance;
}

export { initGalleries, destroyGallery, getGalleryInstance };
export default { initGalleries, destroyGallery, getGalleryInstance };
