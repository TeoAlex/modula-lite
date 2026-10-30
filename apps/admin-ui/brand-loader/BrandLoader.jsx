/**
 * The Modula mark (the six-blade pinwheel of the logo) as a loading
 * aperture: each blade slides out along its own axis and back in turn while
 * the mark turns 60° per loop. It is decorative (`aria-hidden`); the caller
 * puts it in a `role="status"` region, and `label` is the text under it.
 * With reduced motion it stands still.
 *
 * The pre-React boot shell draws the same mark in PHP
 * (`Modula\V2\Admin\Takeover_Boot_Shell`, styled by
 * `assets/css/admin/takeover-boot.css`) before any JS runs, so it cannot
 * render this component; `BrandLoader.test.js` keeps the two in step.
 */

/**
 * One blade in the `-50 -50 100 100` view box, tip up; traced from
 * `assets/images/logo-dark.png`.
 */
export const BRAND_MARK_BLADE_POINTS = '-14,-30 1.5,-46 19,-12';

/**
 * The blades sit every 60°.
 */
export const BRAND_MARK_BLADE_ANGLES = [0, 60, 120, 180, 240, 300];

/**
 * @param {Object} props
 * @param {string} [props.label] Text under the mark ("Loading editor…").
 * @param {number} [props.size]  Mark size in px.
 */
export function BrandLoader({ label, size = 40 }) {
	return (
		<span className="modula-admin-brand-loader">
			<svg
				className="modula-admin-brand-loader__mark"
				width={size}
				height={size}
				viewBox="-50 -50 100 100"
				aria-hidden="true"
				focusable="false"
			>
				<g className="modula-admin-brand-loader__blades">
					{BRAND_MARK_BLADE_ANGLES.map((angle) => (
						<g key={angle} transform={`rotate(${angle})`}>
							<polygon
								className="modula-admin-brand-loader__blade"
								points={BRAND_MARK_BLADE_POINTS}
							/>
						</g>
					))}
				</g>
			</svg>
			{label ? (
				<span className="modula-admin-brand-loader__label">
					{label}
				</span>
			) : null}
		</span>
	);
}
