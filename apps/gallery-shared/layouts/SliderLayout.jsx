/**
 * Modula Gallery - Slider layout (Fancyapps Carousel, align with Modula Pro)
 *
 * @package
 */

import { useEffect, useMemo, useRef } from '@wordpress/element';
import { useSelector } from 'react-redux';
import { Carousel, Autoplay, Arrows, Lazyload, Thumbs } from '@fancyapps/ui';
import { Dots } from '@fancyapps/ui/dist/carousel/carousel.dots.js';
import SliderItem from '../components/SliderItem';
import { galleryItemRowKey } from '../utils/editorPreviewPageBreaks';

/**
 * Refresh per-slide offsets (Carousel internal J list) before reading .offset.
 *
 * @param {*} api - Fancyapps Carousel instance.
 */
function refreshCarouselSlideMetrics(api) {
	const pos = api.getPosition?.();
	if (typeof pos === 'number' && Number.isFinite(pos)) {
		api.getVisibleSlides(pos);
	} else {
		api.getVisibleSlides();
	}
}

/**
 * Animate track position (same-page “step” when slides share one Fancy page).
 *
 * @param {*}      api       - Fancyapps Carousel instance.
 * @param {number} targetPos - Track position k.
 */
function tweenCarouselToPosition(api, targetPos) {
	const from = api.getPosition();
	if (Math.abs(targetPos - from) < 0.5) {
		return;
	}
	const tw = api.getTween?.();
	const opts = api.getOptions?.() || {};
	if (tw && typeof tw.spring === 'function') {
		tw.pause?.();
		tw.spring({ ...opts.tween })
			.from({ pos: from })
			.to({ pos: targetPos })
			.start?.();
	} else if (typeof api.setPosition === 'function') {
		api.setPosition(targetPos);
	}
}

/**
 * Match Pro lightbox device gating when config exposes lightbox_devices.
 *
 * @param {*}      $      jQuery instance.
 * @param {Object} config Gallery flat config.
 * @return {boolean} Whether opening Fancybox is allowed for the current viewport.
 */
function sliderLightboxAllowedOnDevice($, config) {
	if (typeof $ === 'undefined' || !$.fn) {
		return true;
	}
	const devices = config?.lightbox_devices || config?.lightboxDevices;
	if (!devices || devices === 'both') {
		return true;
	}
	const w = $(window).width();
	if (devices === 'mobile') {
		return w < 1024;
	}
	if (devices === 'desktop') {
		return w >= 1024;
	}
	return true;
}

export default function SliderLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);
	const itemsRef = useRef(null);

	const { carouselOptions, useAutoplayPlugin, useThumbsPlugin, navStep } =
		useMemo(() => {
			const sc = config?.sliderCarousel;
			return {
				carouselOptions: sc?.carouselOptions || {},
				useAutoplayPlugin: !!sc?.useAutoplayPlugin,
				useThumbsPlugin: !!sc?.useThumbsPlugin,
				navStep: Math.max(
					0,
					parseInt(sc?.navigationStepBySlide ?? 0, 10)
				),
			};
		}, [config.sliderCarousel]);

	const optionsSignature = useMemo(
		() => JSON.stringify(carouselOptions),
		[carouselOptions]
	);

	/**
	 * Fancy Carousel rewires the DOM under `.modula-items`; React must not reconcile
	 * slide order in place. Remount the root when item order/ids change (e.g. admin reorder).
	 */
	/** Include index so duplicate attachment IDs and permutations remount Fancy Carousel reliably. */
	const carouselItemsMountKey = useMemo(
		() =>
			Array.isArray(items)
				? items
						.map((it, i) => `${i}:${galleryItemRowKey(it, i)}`)
						.join('|')
				: '',
		[items]
	);

	useEffect(() => {
		const mainEl = itemsRef.current;
		if (!mainEl || !Array.isArray(items) || items.length === 0) {
			return undefined;
		}

		const plugins = {
			Arrows,
			Dots,
		};
		if (carouselOptions.Lazyload) {
			plugins.Lazyload = Lazyload;
		}
		if (useAutoplayPlugin) {
			plugins.Autoplay = Autoplay;
		}
		if (useThumbsPlugin) {
			plugins.Thumbs = Thumbs;
		}

		const mainInstance = Carousel(mainEl, carouselOptions, plugins).init();

		/** Bind once per instance so refresh can re-wrap without chaining patches. */
		const nativeNext = mainInstance.next.bind(mainInstance);
		const nativePrev = mainInstance.prev.bind(mainInstance);

		/**
		 * Slick slidesToScroll &lt; slidesToShow: Fancyapps pages are one slide wide
		 * while CSS shows N tiles — override next/prev to jump by scroll count.
		 * Re-apply on refresh (breakpoints / resize) so arrows keep correct steps.
		 *
		 * Uses the leftmost visible slide when possible (Slick-style row advance);
		 * falls back to native next/prev if no page matches (center / merged pages).
		 */
		function patchStepNavigation() {
			if (navStep <= 0) {
				return;
			}
			const slides = mainInstance.getSlides();
			const slideCount = slides.length;
			if (slideCount < 2) {
				return;
			}
			const goBy = (delta) => {
				const inDelta = delta;
				refreshCarouselSlideMetrics(mainInstance);
				const page = mainInstance.getPage();
				let visible = mainInstance.getVisibleSlides(
					mainInstance.getPosition?.()
				);
				if (!Array.isArray(visible) || visible.length === 0) {
					visible = mainInstance.getVisibleSlides();
				}
				let cur = page?.slides?.[0]?.index ?? 0;
				if (Array.isArray(visible) && visible.length > 0) {
					const visIdx = visible.map((s) => s.index);
					cur = Math.min(...visIdx);
				}
				const nextIdx = Math.min(
					Math.max(cur + inDelta, 0),
					slideCount - 1
				);
				if (nextIdx === cur) {
					(inDelta > 0 ? nativeNext : nativePrev)();
					return;
				}
				/*
				 * Prefer track delta from slide offsets (Slick steps by slidesToScroll).
				 * goTo(page) / native next are page-based; forward often fell through to
				 * nativeNext() (~one slide) while prev still used goTo(previous page).
				 * Offset tween matches both directions for arbitrary scroll steps.
				 */
				refreshCarouselSlideMetrics(mainInstance);
				const curSlide = slides[cur];
				const tgtSlide = slides[nextIdx];
				if (
					curSlide &&
					tgtSlide &&
					!curSlide.isVirtual &&
					!tgtSlide.isVirtual &&
					Number.isFinite(curSlide.offset) &&
					Number.isFinite(tgtSlide.offset)
				) {
					let deltaPos = tgtSlide.offset - curSlide.offset;
					if (mainInstance.isRTL?.()) {
						deltaPos = -deltaPos;
					}
					if (Math.abs(deltaPos) > 0.5) {
						let newK = mainInstance.getPosition() + deltaPos;
						const pages = mainInstance.getPages?.() || [];
						if (pages.length > 0) {
							const minP = pages[0].pos;
							const maxP = pages[pages.length - 1].pos;
							newK = Math.max(minP, Math.min(maxP, newK));
						}
						tweenCarouselToPosition(mainInstance, newK);
						return;
					}
				}
				const pTarget = mainInstance.getPageIndex(nextIdx);
				const pCur = mainInstance.getPageIndex();
				if (pTarget >= 0 && pTarget !== pCur) {
					mainInstance.goTo(pTarget, { transition: 'tween' });
					return;
				}
				(inDelta > 0 ? nativeNext : nativePrev)();
			};
			mainInstance.next = () => {
				goBy(navStep);
				return mainInstance;
			};
			mainInstance.prev = () => {
				goBy(-navStep);
				return mainInstance;
			};
		}

		patchStepNavigation();
		mainInstance.on('refresh', patchStepNavigation);

		return () => {
			mainInstance.destroy();
		};
	}, [
		items,
		optionsSignature,
		useAutoplayPlugin,
		useThumbsPlugin,
		navStep,
		carouselOptions,
	]);

	useEffect(() => {
		if (config.lightbox !== 'fancybox') {
			return undefined;
		}
		const win = typeof window !== 'undefined' ? window : undefined;
		const $ = win?.jQuery;
		const main = itemsRef.current;
		if (!$ || !$.fn || !$.modulaFancybox || !main) {
			return undefined;
		}

		const $main = $(main);
		function onClick(e) {
			const target = e.target;
			if (!target || !(target instanceof Element)) {
				return;
			}
			const link = target.closest('.modula-item-link');
			if (!link || link.classList.contains('modula-simple-link')) {
				return;
			}
			e.preventDefault();
			if (!sliderLightboxAllowedOnDevice($, config)) {
				return;
			}
			const slides = $main.find('.f-carousel__track');
			const $items = slides
				.find('.modula-item')
				.filter(':not(.modula-simple-link)');
			const links = $items
				.map(function mapSlide() {
					const $item = $(this);
					const $link = $item.find('.modula-item-link');
					if (!$link.length) {
						return null;
					}
					const $image = $item.find('img.pic');
					let imageLink = $image.data('full');
					if (typeof imageLink === 'undefined') {
						imageLink = $image.attr('src');
					}
					return {
						src: imageLink,
						opts: {
							caption: $link.data('caption'),
							alt: $image.attr('alt'),
							thumb: $link.attr('data-thumb'),
							image_id: $link.attr('data-image-id'),
						},
					};
				})
				.get()
				.filter(Boolean);
			const itemEl = link.closest('.modula-item');
			const index = $items.index(itemEl);
			$.modulaFancybox.open(
				links,
				config.lightboxOpts || {},
				index >= 0 ? index : 0
			);
		}

		$main.on('click.sliderLightbox', '.modula-item-link', onClick);
		return () => {
			$main.off('click.sliderLightbox', '.modula-item-link', onClick);
		};
	}, [config, config.lightbox, config.lightboxOpts, items]);

	return (
		<div className="modula-slider">
			<div
				className="modula-items"
				ref={itemsRef}
				key={carouselItemsMountKey}
			>
				{Array.isArray(items) &&
					items.map((item, idx) => (
						<SliderItem
							key={`slide-${idx}-${String(item?.id ?? '')}`}
							itemData={item}
							config={config}
						/>
					))}
			</div>
		</div>
	);
}
