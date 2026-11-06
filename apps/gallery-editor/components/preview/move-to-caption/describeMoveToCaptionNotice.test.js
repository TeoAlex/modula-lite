import { describeMoveToCaptionNotice } from './describeMoveToCaptionNotice';

describe('describeMoveToCaptionNotice', () => {
	it('shows nothing when no image keeps its caption in Description', () => {
		expect(describeMoveToCaptionNotice(0, null)).toBeNull();
		expect(describeMoveToCaptionNotice(undefined, null)).toBeNull();
	});

	it('counts the images that keep their caption in Description', () => {
		expect(describeMoveToCaptionNotice(3, null)).toEqual({
			message:
				"3 images keep their caption in Description. Albums and other galleries can't show it.",
			skippedMessages: [],
		});
		expect(describeMoveToCaptionNotice(1, null).message).toBe(
			"1 image keeps its caption in Description. Albums and other galleries can't show it."
		);
	});

	it('reports the images a move skipped', () => {
		const outcome = {
			moved: [201],
			skipped: [
				{ id: 205, reason: 'cannot_edit' },
				{ id: 206, reason: 'cannot_edit' },
				{ id: 207, reason: 'write_failed' },
			],
		};

		expect(describeMoveToCaptionNotice(3, outcome).skippedMessages).toEqual(
			[
				"2 images were skipped because you can't edit them.",
				"1 image couldn't be moved. Try again.",
			]
		);
	});

	it('hides the notice once nothing is left to move, even after a move', () => {
		expect(
			describeMoveToCaptionNotice(0, { moved: [201], skipped: [] })
		).toBeNull();
	});
});
