/* @jest-environment node */

/**
 * Seam: shared Slider number-field commit — draft while typing, clamp after debounce/flush.
 *
 * @package
 */

import {
	SLIDER_NUMBER_DEBOUNCE_MS,
	createSliderNumberCommit,
} from './sliderNumberCommitPolicy';

describe('Slider number-field commit', () => {
	beforeEach(() => {
		jest.useFakeTimers();
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	it('lets 1 then 6 commit 16 when min is 8, instead of clamping each keystroke', () => {
		const onChange = jest.fn();
		const commit = createSliderNumberCommit({
			min: 8,
			max: 72,
			onChange,
		});

		commit.schedule('1');
		expect(onChange).not.toHaveBeenCalled();

		commit.schedule('16');
		expect(onChange).not.toHaveBeenCalled();

		jest.advanceTimersByTime(SLIDER_NUMBER_DEBOUNCE_MS);

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith(16);
	});

	it('flushes a pending debounce on blur so the last draft is clamped immediately', () => {
		const onChange = jest.fn();
		const commit = createSliderNumberCommit({
			min: 8,
			max: 72,
			onChange,
		});

		commit.schedule('16');
		expect(onChange).not.toHaveBeenCalled();

		commit.flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith(16);

		jest.advanceTimersByTime(SLIDER_NUMBER_DEBOUNCE_MS);
		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it('commits an in-range range-thumb value immediately', () => {
		const onChange = jest.fn();
		const commit = createSliderNumberCommit({
			min: 8,
			max: 72,
			onChange,
		});

		commit.schedule('1');
		commit.commitNow(24);

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith(24);

		jest.advanceTimersByTime(SLIDER_NUMBER_DEBOUNCE_MS);
		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it('clamps a below-min draft to min after the typing pause', () => {
		const onChange = jest.fn();
		const commit = createSliderNumberCommit({
			min: 8,
			max: 72,
			onChange,
		});

		commit.schedule('1');
		jest.advanceTimersByTime(SLIDER_NUMBER_DEBOUNCE_MS);

		expect(onChange).toHaveBeenCalledWith(8);
	});

	it('clamps an above-max draft to max after the typing pause', () => {
		const onChange = jest.fn();
		const commit = createSliderNumberCommit({
			min: 8,
			max: 72,
			onChange,
		});

		commit.schedule('99');
		jest.advanceTimersByTime(SLIDER_NUMBER_DEBOUNCE_MS);

		expect(onChange).toHaveBeenCalledWith(72);
	});

	it('resolves an empty or non-numeric draft to min on commit', () => {
		const onChange = jest.fn();
		const commit = createSliderNumberCommit({
			min: 8,
			max: 72,
			onChange,
		});

		commit.schedule('');
		commit.flush();
		expect(onChange).toHaveBeenLastCalledWith(8);

		commit.schedule('abc');
		commit.flush();
		expect(onChange).toHaveBeenLastCalledWith(8);
	});

	it('does not commit until the debounce delay has elapsed', () => {
		expect(SLIDER_NUMBER_DEBOUNCE_MS).toBeGreaterThanOrEqual(300);
		expect(SLIDER_NUMBER_DEBOUNCE_MS).toBeLessThanOrEqual(500);

		const onChange = jest.fn();
		const commit = createSliderNumberCommit({
			min: 8,
			max: 72,
			onChange,
		});

		commit.schedule('16');
		jest.advanceTimersByTime(SLIDER_NUMBER_DEBOUNCE_MS - 1);
		expect(onChange).not.toHaveBeenCalled();

		jest.advanceTimersByTime(1);
		expect(onChange).toHaveBeenCalledWith(16);
	});

	it('cancel drops a pending draft so a later debounce does not emit', () => {
		const onChange = jest.fn();
		const commit = createSliderNumberCommit({
			min: 8,
			max: 72,
			onChange,
		});

		commit.schedule('16');
		commit.cancel();
		jest.advanceTimersByTime(SLIDER_NUMBER_DEBOUNCE_MS);

		expect(onChange).not.toHaveBeenCalled();
	});

	it('clamps with the latest min and max after setBounds', () => {
		const onChange = jest.fn();
		const commit = createSliderNumberCommit({
			min: 8,
			max: 72,
			onChange,
		});

		commit.setBounds(0, 100);
		commit.schedule('1');
		commit.flush();

		expect(onChange).toHaveBeenCalledWith(1);
	});
});
