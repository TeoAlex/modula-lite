import { filterFolderTreeByName } from './treeSearch';

const tree = [
	{
		id: 1,
		name: 'Animals',
		children: [
			{
				id: 2,
				name: 'Cats',
				children: [{ id: 3, name: 'Tabby', children: [] }],
			},
			{ id: 4, name: 'Dogs', children: [] },
		],
	},
	{
		id: 5,
		name: 'Plants',
		children: [{ id: 6, name: 'Ferns', children: [] }],
	},
];

describe('filterFolderTreeByName', () => {
	it('returns the full tree for an empty or whitespace-only query', () => {
		expect(filterFolderTreeByName(tree, '')).toEqual(tree);
		expect(filterFolderTreeByName(tree, '   ')).toEqual(tree);
		expect(filterFolderTreeByName(tree, null)).toEqual(tree);
		expect(filterFolderTreeByName(tree, undefined)).toEqual(tree);
	});

	it('matches case-insensitively on media folder name substring', () => {
		expect(filterFolderTreeByName(tree, 'CAT')).toEqual([
			{
				id: 1,
				name: 'Animals',
				children: [
					{
						id: 2,
						name: 'Cats',
						children: [],
					},
				],
			},
		]);
	});

	it('keeps ancestors of a nested name hit and hides unrelated branches', () => {
		expect(filterFolderTreeByName(tree, 'tabby')).toEqual([
			{
				id: 1,
				name: 'Animals',
				children: [
					{
						id: 2,
						name: 'Cats',
						children: [{ id: 3, name: 'Tabby', children: [] }],
					},
				],
			},
		]);
	});

	it('returns an empty tree when nothing matches', () => {
		expect(filterFolderTreeByName(tree, 'zzz')).toEqual([]);
	});

	it('keeps the selected media folder path when its name does not match', () => {
		expect(filterFolderTreeByName(tree, 'ferns', 3)).toEqual([
			{
				id: 1,
				name: 'Animals',
				children: [
					{
						id: 2,
						name: 'Cats',
						children: [{ id: 3, name: 'Tabby', children: [] }],
					},
				],
			},
			{
				id: 5,
				name: 'Plants',
				children: [{ id: 6, name: 'Ferns', children: [] }],
			},
		]);
	});

	it('ignores All / Uncategorized selected views for keep-path', () => {
		expect(filterFolderTreeByName(tree, 'zzz', 'all')).toEqual([]);
		expect(filterFolderTreeByName(tree, 'zzz', 'uncategorized')).toEqual(
			[]
		);
	});
});
