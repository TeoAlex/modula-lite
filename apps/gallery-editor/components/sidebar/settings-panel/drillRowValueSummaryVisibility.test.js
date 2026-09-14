/**
 * Seam: whether settings-hub drill rows show the secondary value summary.
 *
 * @package
 */

import { shouldShowDrillRowValueSummary } from './drillRowValueSummaryVisibility';

describe('shouldShowDrillRowValueSummary', () => {
	it('hides the secondary summary under hub drill rows', () => {
		expect(shouldShowDrillRowValueSummary()).toBe(false);
	});
});
