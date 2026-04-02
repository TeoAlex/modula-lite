/**
 * Map grouped v2 settings to Fancyapps Carousel options (align with Modula Pro js_slider_config).
 * Uses @fancyapps/ui v6 option names (e.g. slidesPerPage, initialPage).
 * Thumbnail strip: Fancyapps Thumbs plugin (not a second Sync carousel).
 *
 * @package
 */

/**
 * CSS width for each slide so N slides fit in the viewport (see .f-carousel__slide width).
 *
 * @param {number} n - slidesToShow (visible count).
 * @return {string}
 */
function carouselSlideWidthVar(n) {
	if (n <= 1) {
		return '100%';
	}
	return `calc((100% - var(--f-carousel-gap, 0px) * (${n} - 1)) / ${n})`;
}

/**
 * First horizontal padding value in px (Slick centerPadding is often "50px" or "0 50px").
 *
 * @param {unknown} raw
 * @return {number}
 */
function parseCenterPaddingPx(raw) {
	if (raw === undefined || raw === null) {
		return 0;
	}
	if (typeof raw === 'number' && Number.isFinite(raw)) {
		return Math.max(0, raw);
	}
	const s = String(raw).trim();
	if (s === '') {
		return 0;
	}
	const matches = s.match(/\d+(?:\.\d+)?px/gi);
	if (matches && matches.length) {
		return Math.max(
			0,
			parseFloat(matches[matches.length - 1].replace(/px/i, '')) || 0
		);
	}
	const n = parseInt(s, 10);
	return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Pro parity (class-enqueue.php): center mode narrows tiles so neighbors peek.
 * Non-center uses equal flex + --f-carousel-gap.
 *
 * @param {number} n
 * @param {boolean} centerMode
 * @param {unknown} centerPaddingRaw
 * @param {number} gutterPx
 * @return {string}
 */
function carouselSlideWidthForRow(n, centerMode, centerPaddingRaw, gutterPx) {
	const g = Math.max(0, gutterPx);
	/**
	 * Single “main” slide + center: Slick shows neighbors by narrowing each cell
	 * (not by padding inside the slide — that only adds empty bands). Peek on each
	 * side ≈ centerPadding; if unset, use a sensible default.
	 */
	if (n <= 1) {
		if (!centerMode) {
			return '100%';
		}
		let pad = parseCenterPaddingPx(centerPaddingRaw);
		if (pad <= 0) {
			pad = 50;
		}
		return `calc(100% - ${2 * pad}px - ${g}px * 2)`;
	}
	if (centerMode) {
		const pad = parseCenterPaddingPx(centerPaddingRaw);
		return `calc((100% / ${n}) - ${pad}px - ${g}px * (${n} + 1))`;
	}
	return carouselSlideWidthVar(n);
}

/**
 * @param {unknown} v
 * @return {boolean} Normalized toggle from schema/API values.
 */
export function toBool(v) {
	if (v === true || v === 1 || v === '1') {
		return true;
	}
	if (typeof v === 'string' && v.toLowerCase().trim() === 'true') {
		return true;
	}
	return false;
}

/**
 * @param {Object} settings - Grouped v2 settings.
 * @return {{
 *   carouselOptions: Object,
 *   useAutoplayPlugin: boolean,
 *   useThumbsPlugin: boolean,
 *   navigationStepBySlide: number
 * }} Options and plugin flags for Carousel().init().
 */
export function sliderSettingsToCarousel(settings) {
	const slider = settings?.slider || {};
	const performance = settings?.performance || {};
	const responsive = settings?.responsive || {};
	const general = settings?.general || {};
	const layout = settings?.layout || {};

	const slidesToShow = Math.max(1, parseInt(slider.slidesToShow ?? 1, 10));
	const slidesToScrollRaw = parseInt(slider.slidesToScroll ?? 1, 10);
	const slidesToScroll = Math.max(
		1,
		Math.min(slidesToShow, Number.isFinite(slidesToScrollRaw) ? slidesToScrollRaw : 1)
	);
	let initialPage = parseInt(slider.initialSlide ?? 0, 10);
	if (initialPage > 0) {
		initialPage -= 1;
	}
	initialPage = Math.max(0, initialPage);

	const adaptiveHeight = toBool(slider.adaptiveHeight);
	const draggable = toBool(
		slider.draggable === undefined ? true : slider.draggable
	);
	const arrowsOn = toBool(slider.arrows === undefined ? true : slider.arrows);

	/** Same gate as legacy Pro thumbnail rail: single main slide + syncing on. */
	const useThumbsPlugin = toBool(slider.syncing) && slidesToShow === 1;

	const centerModeOn = toBool(slider.centerMode);
	const gutterPx = Math.max(
		0,
		parseInt(layout.gutter ?? 10, 10)
	);

	/** @type {Record<string, unknown>} */
	const carouselOptions = {
		adaptiveHeight,
		/** Slick-style “card” track: centered slide + peeking neighbors (see StackBlitz Slick demos). */
		center: centerModeOn,
		Dots: toBool(slider.dots),
		transition: toBool(slider.fade) ? 'fade' : 'slide',
		infinite: toBool(
			slider.infinite === undefined ? true : slider.infinite
		),
		pauseOnHover: toBool(slider.pauseOnHover),
		/**
		 * Fancyapps packs slides into pages using each slide's computed width.
		 * Numeric slidesPerPage: 1 = one slide per page = only one tile visible even when
		 * --f-carousel-slide-width shows N columns — use "auto" so width/CSS drives visibles.
		 * Arrow step when slidesToScroll < slidesToShow is handled in SliderLayout (patchStepNavigation).
		 */
		slidesPerPage: slidesToShow > 1 ? 'auto' : 1,
		rtl: toBool(slider.rtl),
		initialPage,
		/**
		 * fill stretches the active page to the viewport. That breaks centerMode peek
		 * for slidesToShow 1 (neighbors must stay visible at the sides).
		 */
		fill: slidesToShow <= 1 && !centerModeOn,
		Arrows: arrowsOn,
	};

	if (useThumbsPlugin) {
		const gutter = Math.max(
			0,
			parseInt(slider.syncingNavThumbnailsGutter ?? 10, 10)
		);
		const borderRaw = slider.syncingNavThumbnailsBorderColor;
		const borderColor =
			typeof borderRaw === 'string' && borderRaw.trim() !== ''
				? borderRaw.trim()
				: '#000000';

		carouselOptions.Thumbs = {
			type: 'modern',
			minCount: 1,
			showOnStart: true,
		};
		carouselOptions.style = {
			...(carouselOptions.style || {}),
			'--f-thumbs-gap': `${gutter}px`,
			'--f-thumb-selected-shadow': `0 0 0 2px ${borderColor}`,
		};
	} else {
		carouselOptions.Thumbs = false;
	}

	if (!draggable) {
		carouselOptions.gestures = false;
	}

	if (toBool(performance.lazyLoad)) {
		carouselOptions.Lazyload = {
			preload: adaptiveHeight ? 2 : 1,
		};
	}

	/**
	 * Set slide width + gap for multi-tile rows, and for single-slide centerMode
	 * so adjacent slides peek (Fancyapps default 100% would hide neighbors).
	 */
	if (slidesToShow > 1 || (slidesToShow === 1 && centerModeOn)) {
		carouselOptions.style = {
			...(carouselOptions.style || {}),
			'--f-carousel-gap': `${gutterPx}px`,
			'--f-carousel-slide-width': carouselSlideWidthForRow(
				slidesToShow,
				centerModeOn,
				slider.centerPadding,
				gutterPx
			),
		};
	}

	if (toBool(responsive.enableResponsive)) {
		const tabletSlides = Math.max(
			1,
			parseInt(slider.tabletSlides ?? 1, 10)
		);
		const mobileSlides = Math.max(
			1,
			parseInt(slider.mobileSlides ?? 1, 10)
		);
		const tabletGutterPx = Math.max(
			0,
			parseInt(layout.tabletGutter ?? gutterPx, 10)
		);
		const mobileGutterPx = Math.max(
			0,
			parseInt(layout.mobileGutter ?? gutterPx, 10)
		);
		carouselOptions.breakpoints = {
			'(max-width: 1024px)': {
				slidesPerPage: tabletSlides > 1 ? 'auto' : tabletSlides,
				style: {
					'--f-carousel-gap': `${tabletGutterPx}px`,
					'--f-carousel-slide-width': carouselSlideWidthForRow(
						tabletSlides,
						centerModeOn,
						slider.centerPadding,
						tabletGutterPx
					),
				},
			},
			'(max-width: 600px)': {
				slidesPerPage: mobileSlides > 1 ? 'auto' : mobileSlides,
				style: {
					'--f-carousel-gap': `${mobileGutterPx}px`,
					'--f-carousel-slide-width': carouselSlideWidthForRow(
						mobileSlides,
						centerModeOn,
						slider.centerPadding,
						mobileGutterPx
					),
				},
			},
		};
	}

	const widthStr =
		typeof general.width === 'string' ? general.width.trim() : '';
	/** snapSlides + multi-tile rows fight; keep for single-slide / Pro parity only. */
	if (widthStr !== '' && slidesToShow <= 1) {
		carouselOptions.snapSlides = widthStr.toLowerCase();
	}

	const autoplayOn = toBool(slider.autoplay);
	if (autoplayOn) {
		carouselOptions.Autoplay = {
			autoStart: true,
			timeout: Math.max(0, parseInt(slider.autoplaySpeed ?? 3000, 10)),
			pauseOnHover: toBool(slider.pauseOnHover),
		};
	}

	const speed = parseInt(slider.speed ?? 300, 10);
	if (Number.isFinite(speed) && speed > 0) {
		carouselOptions.tween = {
			friction: Math.max(10, Math.round(6000 / speed)),
		};
	}

	/**
	 * Slick centerPadding as inset on each slide — duplicates the “peek” when
	 * centerMode already shrinks --f-carousel-slide-width (empty white gutters).
	 * Keep only for non-center layouts that still send centerPadding.
	 */
	if (
		!centerModeOn &&
		typeof slider.centerPadding === 'string' &&
		slider.centerPadding.trim() !== ''
	) {
		const padRaw = slider.centerPadding.trim();
		const padCss =
			padRaw.includes(' ') || padRaw.includes(',') ? padRaw : `0 ${padRaw}`;
		carouselOptions.style = {
			...(carouselOptions.style || {}),
			'--f-carousel-slide-padding': padCss,
		};
	}

	/** Arrow prev/next: jump by scroll count when not moving a full row at once. */
	const navigationStepBySlide =
		slidesToShow > 1 && slidesToScroll < slidesToShow ? slidesToScroll : 0;

	return {
		carouselOptions,
		useAutoplayPlugin: autoplayOn,
		useThumbsPlugin,
		navigationStepBySlide,
	};
}
