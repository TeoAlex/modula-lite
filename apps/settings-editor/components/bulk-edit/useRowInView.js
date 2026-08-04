import { useEffect, useState } from '@wordpress/element';

/**
 * Lazy-mount heavy row content (TinyMCE) when near the viewport.
 *
 * @param {import('react').RefObject<HTMLElement|null>} ref
 * @return {boolean}
 */
export function useRowInView(ref) {
	const [inView, setInView] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (!el || inView) {
			return undefined;
		}
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					setInView(true);
				}
			},
			{ root: null, rootMargin: '120px', threshold: 0 }
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, [ref, inView]);

	return inView;
}
