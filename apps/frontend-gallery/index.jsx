/**
 * Modula Gallery - React entry
 * Bootstrap: load data from DOM (PHP-printed JSON), preload store, mount React per gallery.
 *
 * @package
 */
import './index.scss';
import { createRoot } from '@wordpress/element';
import { Provider } from 'react-redux';
import { loadGalleryData, createDefaultData } from './utils/data-loader';
import { buildPreloadedState } from './utils/preloadState';
import { createGalleryStore } from './store';
import Gallery from './components/Gallery';

const galleryRoots = new Map();

function initGalleries() {
	const elements = document.querySelectorAll(
		'.modula.modula-gallery:not(.modula-gallery-initialized)'
	);

	elements.forEach((element) => {
		if (element.classList.contains('modula-gallery-initialized')) {
			return;
		}

		const galleryData =
			loadGalleryData(element) || createDefaultData(element);
		const preloadedState = buildPreloadedState(galleryData, element);
		const store = createGalleryStore(preloadedState);
		const root = createRoot(element);
		root.render(
			<Provider store={store}>
				<Gallery />
			</Provider>
		);

		const galleryId =
			element.id ||
			`modula-${Date.now()}-${Math.random().toString(36).slice(2)}`;
		galleryRoots.set(galleryId, { root, store });
		element.dataset.modulaInstanceId = galleryId;
		element._modulaRoot = root;
		element._modulaStore = store;
		element.classList.add('modula-gallery-initialized');
	});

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
	document.addEventListener('DOMContentLoaded', initGalleries);
} else {
	initGalleries();
}

if (typeof window !== 'undefined') {
	window.ModulaGalleryInit = initGalleries;
	window.ModulaGalleryDestroy = destroyGallery;
	window.ModulaGalleryGetInstance = getGalleryInstance;
}

export { initGalleries, destroyGallery, getGalleryInstance };
export default { initGalleries, destroyGallery, getGalleryInstance };
