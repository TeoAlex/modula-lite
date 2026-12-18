/* global jQuery */
/**
 * Builder preview: a page builder inserts the gallery HTML after the page has loaded, so the
 * gallery scripts have to be started on it, and stopped before the builder replaces it. Both
 * gallery scripts relayout by themselves when their root changes width.
 *
 * window.ModulaBuilderPreview.init( container ) / .destroy( container ), for builders that
 * call them; .observe( containerSelector ), for builders that only inject the HTML. A builder
 * that copies scripts into its own frame (Divi 4) sets window.modulaBuilderPreviewContainers to
 * that selector before this script instead, as an inline script there runs before this one loads.
 *
 * init() then fires the jQuery event `modula_builder_preview_init` on document, with the container.
 */
(function ($, window) {
	// Beta galleries: the visitor renderer mounts them.
	const betaGallerySelector = '.modula-gallery-modern';
	// Classic and Beta gallery roots are `.modula`; Pro's classic Slider root is only `.modula-slider`.
	const galleryRootSelector = '.modula, .modula-slider';

	/**
	 * @param {jQuery} $gallery A classic gallery root.
	 */
	function destroyClassicGallery($gallery) {
		const instance = $gallery.data('plugin_modulaGallery');

		if (instance) {
			instance.destroy();
			$gallery.removeData('plugin_modulaGallery');
		}
	}

	/**
	 * Start the classic gallery script on each root, from the root's own config.
	 *
	 * @param {jQuery} $galleries Classic gallery roots.
	 */
	function initClassicGalleries($galleries) {
		if ('function' !== typeof $.fn.modulaGallery) {
			return;
		}

		$galleries.each(function () {
			const $gallery = $(this);

			destroyClassicGallery($gallery);
			$gallery.modulaGallery($gallery.data('config'));
		});
	}

	let betaStylesLoaded;

	/**
	 * Add the Beta stylesheet and inline styles once. They also style a classic gallery's filter
	 * bar, so the builder adds them only for a Beta gallery, as a visitor page loads them.
	 *
	 * @return {Promise<void>} Settles once the stylesheet has loaded or failed; the gallery mounts either way.
	 */
	function loadBetaStyles() {
		if (betaStylesLoaded) {
			return betaStylesLoaded;
		}
		const styles = window.modulaBuilderPreviewBetaStyles;

		if (!styles) {
			betaStylesLoaded = Promise.resolve();
			return betaStylesLoaded;
		}
		const inline = document.createElement('style');
		inline.textContent = styles.inlineCss;
		document.head.appendChild(inline);

		betaStylesLoaded = new Promise((resolve) => {
			const link = document.createElement('link');
			link.rel = 'stylesheet';
			link.href = styles.href;
			link.addEventListener('load', () => resolve());
			link.addEventListener('error', () => resolve());
			document.head.appendChild(link);
		});
		return betaStylesLoaded;
	}

	// Events that open the lightbox or follow a link. Divi selects a module on mousedown and
	// mouseup, so it needs none of them.
	const activationEvents = ['click', 'keydown', 'keypress'];

	/**
	 * Stop a click, Enter or Space on a gallery on its way down, before the gallery's own listeners
	 * see it.
	 *
	 * @param {Event} event Event inside a builder container.
	 */
	function blockActivation(event) {
		if ('click' !== event.type && 'Enter' !== event.key && ' ' !== event.key) {
			return;
		}
		// Divi 4's container is the module, which also holds the builder's own toolbar.
		if (!(event.target instanceof Element) || !event.target.closest(galleryRootSelector)) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
	}

	/**
	 * @param {Element} container Element holding the injected gallery HTML.
	 */
	function init(container) {
		// Adding the same listener twice keeps one, so init() can run again on new HTML.
		activationEvents.forEach((type) =>
			container.addEventListener(type, blockActivation, true)
		);

		const $galleries = $(container).find('.modula-gallery');

		initClassicGalleries($galleries.not(betaGallerySelector));

		if (
			$galleries.filter(betaGallerySelector).length > 0 &&
			'function' === typeof window.ModulaGalleryInit
		) {
			loadBetaStyles().then(() => window.ModulaGalleryInit());
		}

		// For add-ons whose gallery roots are not .modula-gallery, such as Pro's classic Slider.
		$(document).trigger('modula_builder_preview_init', [container]);
	}

	/**
	 * @param {jQuery} $galleries Classic and Beta gallery roots to stop.
	 */
	function destroyGalleries($galleries) {
		$galleries.each(function () {
			const $gallery = $(this);

			if (!$gallery.is(betaGallerySelector)) {
				destroyClassicGallery($gallery);
				return;
			}
			if ('function' === typeof window.ModulaGalleryDestroy) {
				window.ModulaGalleryDestroy(this);
			}
		});
	}

	/**
	 * @param {Element} container Element whose gallery HTML is about to be replaced or removed.
	 */
	function destroy(container) {
		activationEvents.forEach((type) =>
			container.removeEventListener(type, blockActivation, true)
		);
		destroyGalleries($(container).find('.modula-gallery'));
	}

	/**
	 * @param {Node}   node              Node a builder or a gallery added to the document.
	 * @param {string} containerSelector Selector of the builder's module elements.
	 * @return {Element[]} The containers the node brought new gallery HTML into, or holds.
	 */
	function containersOfAddedNode(node, containerSelector) {
		if (Node.ELEMENT_NODE !== node.nodeType) {
			return [];
		}
		// Divi 4 adds its hover controls inside the module; restarting a gallery reshuffles it.
		if (!node.matches(galleryRootSelector) && !node.querySelector(galleryRootSelector)) {
			return [];
		}
		// A gallery changes its own markup as it lays out; that is no new gallery.
		if (node.parentElement && node.parentElement.closest(galleryRootSelector)) {
			return [];
		}
		const container = node.closest(containerSelector);
		return container
			? [container]
			: Array.from(node.querySelectorAll(containerSelector));
	}

	/**
	 * Stop the galleries in a node the builder took out of the document.
	 *
	 * @param {Node} node Removed node.
	 */
	function destroyRemovedGalleries(node) {
		// A node the builder moved is back in the document by now.
		if (Node.ELEMENT_NODE !== node.nodeType || node.isConnected) {
			return;
		}
		const roots = node.matches('.modula-gallery')
			? [node]
			: Array.from(node.querySelectorAll('.modula-gallery'));
		destroyGalleries($(roots));
	}

	/**
	 * Start the galleries in builder containers, now and whenever the builder injects new gallery
	 * HTML, for builders that do not call init() themselves (Divi 4).
	 *
	 * @param {string} containerSelector Selector of the builder's module elements.
	 * @return {MutationObserver} The observer, for disconnect().
	 */
	function observe(containerSelector) {
		const initWithGalleries = (container) => {
			if (container.querySelector(galleryRootSelector)) {
				init(container);
			}
		};
		document.querySelectorAll(containerSelector).forEach(initWithGalleries);

		const observer = new MutationObserver((records) => {
			records
				.flatMap(({ removedNodes }) => Array.from(removedNodes))
				.forEach(destroyRemovedGalleries);

			const containers = records
				.flatMap(({ addedNodes }) => Array.from(addedNodes))
				.flatMap((node) => containersOfAddedNode(node, containerSelector));
			new Set(containers).forEach(initWithGalleries);
		});
		observer.observe(document.body, { childList: true, subtree: true });
		return observer;
	}

	window.ModulaBuilderPreview = { init, destroy, observe };

	if (window.modulaBuilderPreviewContainers) {
		observe(window.modulaBuilderPreviewContainers);
	}
})(jQuery, window);
