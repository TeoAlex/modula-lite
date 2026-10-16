import { toggledCaptionFields } from './captionFields';

describe('toggledCaptionFields', () => {
	it('adds a field that is checked', () => {
		expect(
			toggledCaptionFields(
				{ alt: true, title: false, caption: false },
				'caption',
				true
			)
		).toEqual({ alt: true, title: false, caption: true });
	});

	it('removes a field while another stays checked', () => {
		expect(
			toggledCaptionFields(
				{ alt: true, title: true, caption: false },
				'alt',
				false
			)
		).toEqual({ alt: false, title: true, caption: false });
	});

	it('keeps at least one field checked', () => {
		const selected = { alt: false, title: true, caption: false };

		expect(toggledCaptionFields(selected, 'title', false)).toBe(selected);
	});
});
