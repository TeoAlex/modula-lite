/**
 * Seam: hub drill/section visibility after field gates (Lite/Pro, visibleWhen).
 * Headings are not children — nested stacks drop orphan headings.
 *
 * @jest-environment node
 */

jest.mock('../data/formSchema', () => ({
	getEnrichedFieldByGroupedPath: () => null,
	findFieldByGroupedPath: () => null,
}));

jest.mock('../utils/getGroupedPathsForHubDrillSection', () => ({
	getGroupedPathsForHubDrillSection: () => [],
}));

describe('hub section visibility', () => {
	const grouped = { lightbox: { lightbox: 'fancybox' } };

	function headingField() {
		return {
			groupedPath: 'lightbox.sectionClick',
			control: { kind: 'heading' },
			schema: {},
		};
	}

	function liteHiddenField() {
		return {
			groupedPath: 'lightbox.doubleClick',
			control: { kind: 'toggle' },
			schema: { editorShowInLite: false },
		};
	}

	function liteVisibleField() {
		return {
			groupedPath: 'lightbox.loop',
			control: { kind: 'toggle' },
			schema: { editorShowInLite: true },
		};
	}

	it('hides a drill whose children are all headings or Lite-gated', async () => {
		const { hubChildFieldsHaveVisibleContent } = await import(
			'./hubSectionVisibility'
		);

		expect(
			hubChildFieldsHaveVisibleContent(
				[headingField(), liteHiddenField()],
				grouped
			)
		).toBe(false);
	});

	it('shows a drill when one child remains visible', async () => {
		const { hubChildFieldsHaveVisibleContent } = await import(
			'./hubSectionVisibility'
		);

		expect(
			hubChildFieldsHaveVisibleContent(
				[headingField(), liteHiddenField(), liteVisibleField()],
				grouped
			)
		).toBe(true);
	});

	it('hides a drill whose only real child is hidden by visibleWhen', async () => {
		const { hubChildFieldsHaveVisibleContent } = await import(
			'./hubSectionVisibility'
		);

		const gated = {
			groupedPath: 'lightbox.clickSlide',
			control: { kind: 'toggle' },
			schema: {
				editorVisibleWhen: {
					path: 'lightbox.lightbox',
					eq: 'never',
				},
			},
		};

		expect(
			hubChildFieldsHaveVisibleContent([headingField(), gated], grouped)
		).toBe(false);
	});

	it('hides Buttons in the viewer when every child is Lite-gated', async () => {
		const { hubChildFieldsHaveVisibleContent } = await import(
			'./hubSectionVisibility'
		);

		const toolbarFields = [
			{
				groupedPath: 'lightbox.sectionToolbar',
				control: { kind: 'heading' },
				schema: {},
			},
			{
				groupedPath: 'lightbox.toolbar',
				control: { kind: 'toggle' },
				schema: { editorShowInLite: false },
			},
			{
				groupedPath: 'lightbox.close',
				control: { kind: 'toggle' },
				schema: { editorShowInLite: false },
			},
			{
				groupedPath: 'lightbox.thumbs',
				control: { kind: 'toggle' },
				schema: { editorShowInLite: false },
			},
			{
				groupedPath: 'lightbox.download',
				control: { kind: 'toggle' },
				schema: { editorShowInLite: false },
			},
		];

		expect(hubChildFieldsHaveVisibleContent(toolbarFields, grouped)).toBe(
			false
		);
	});
});
