/**
 * Story layout chrome: segmented progress (Instagram-style) + tap zones for prev/next.
 * Sits above slides; center band uses pointer-events: none so lightbox links keep working.
 *
 * @package
 */

/**
 * @param {Object} props
 * @param {number} props.total
 * @param {number} props.activeIndex
 * @param {() => void} props.onPrev
 * @param {() => void} props.onNext
 */
export default function StoryChrome({
	total,
	activeIndex,
	onPrev,
	onNext,
}) {
	if (!total) {
		return null;
	}

	return (
		<div className="modula-story-chrome">
			<div className="modula-story-progress" role="presentation">
				{Array.from({ length: total }, (_, i) => (
					<div key={i} className="modula-story-progress__seg">
						<span
							className={
								i < activeIndex
									? 'modula-story-progress__fill is-done'
									: i === activeIndex
										? 'modula-story-progress__fill is-active'
										: 'modula-story-progress__fill'
							}
						/>
					</div>
				))}
			</div>
			<div className="modula-story-taps">
				<button
					type="button"
					className="modula-story-tap modula-story-tap--prev"
					onClick={(e) => {
						e.stopPropagation();
						onPrev();
					}}
					aria-label="Previous slide"
				/>
				<span
					className="modula-story-tap modula-story-tap--pass"
					aria-hidden="true"
				/>
				<button
					type="button"
					className="modula-story-tap modula-story-tap--next"
					onClick={(e) => {
						e.stopPropagation();
						onNext();
					}}
					aria-label="Next slide"
				/>
			</div>
		</div>
	);
}
