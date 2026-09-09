/**
 * @jest-environment node
 */

import fs from 'fs';
import path from 'path';

describe('MediaLibrarySidebar hook order', () => {
	it('declares loadTree before runIngest so the useCallback deps are not in the TDZ', () => {
		const source = fs.readFileSync(
			path.join(__dirname, 'MediaLibrarySidebar.jsx'),
			'utf8'
		);
		const loadTree = source.indexOf('const loadTree = useCallback');
		const runIngest = source.indexOf('const runIngest = useCallback');

		expect(loadTree).toBeGreaterThan(-1);
		expect(runIngest).toBeGreaterThan(-1);
		expect(loadTree).toBeLessThan(runIngest);
	});

	it('refreshes the Media Library grid after folder offload, onload, and transfer polls', () => {
		const source = fs.readFileSync(
			path.join(__dirname, 'MediaLibrarySidebar.jsx'),
			'utf8'
		);
		const offload = source.slice(
			source.indexOf('const onOffloadFolder'),
			source.indexOf('const onOnloadFolder')
		);
		const onload = source.slice(
			source.indexOf('const onOnloadFolder'),
			source.indexOf('const onCancelFolderTransfer')
		);
		const poll = source.slice(
			source.indexOf('const refreshFolderTransferStatus'),
			source.indexOf('useEffect(() => {')
		);

		expect(offload).toContain('refreshFolderLibrary');
		expect(onload).toContain('refreshFolderLibrary');
		expect(poll).toContain('shouldRefreshLibraryForFolderTransfer');
		expect(poll).toContain('refreshFolderLibrary');
		expect(source).toContain(
			'shouldRefreshLibraryForFolderTransfer(previous, next)'
		);
	});
});
