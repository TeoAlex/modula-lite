/**
 * Upstream Prettier with the WordPress options. `parenSpacing` only applies
 * under the `wp-prettier` fork, which this project does not install, so code
 * is formatted without spaces inside parentheses. ESLint's `prettier/prettier`
 * rule reads this same config.
 */
module.exports = require('@wordpress/prettier-config');
