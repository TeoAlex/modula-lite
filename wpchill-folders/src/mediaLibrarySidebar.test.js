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
});
