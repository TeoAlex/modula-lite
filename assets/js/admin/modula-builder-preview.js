/* global jQuery */
/**
 * Builder preview: a page builder inserts the gallery HTML after the page has loaded, so the
 * gallery scripts have to be started on it, and stopped before the builder replaces it. Both
 * gallery scripts relayout by themselves when their root changes width.
 *
 * window.ModulaBuilderPreview.init( container ) / .destroy( container )
 *
 * init() then fires the jQuery event `modula_builder_preview_init` on document, with the container.
 */
(function ($, window) {
	// Beta galleries: the visitor renderer mounts them.
	const betaGallerySelector = '.modula-gallery-modern';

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
	 * Stop a click, Enter or Space on its way down, before the gallery's own listeners see it.
	 *
	 * @param {Event} event Event inside a builder container.
	 */
	function blockActivation(event) {
		if ('click' !== event.type && 'Enter' !== event.key && ' ' !== event.key) {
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
	 * @param {Element} container Element whose gallery HTML is about to be replaced or removed.
	 */
	function destroy(container) {
		activationEvents.forEach((type) =>
			container.removeEventListener(type, blockActivation, true)
		);
		$(container)
			.find('.modula-gallery')
			.each(function () {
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

	window.ModulaBuilderPreview = { init, destroy };
})(jQuery, window);
