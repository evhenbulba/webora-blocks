const { defineConfig } = require( '@playwright/test' );

// wp-env runs the tests site on port 8891 (see .wp-env.json); the base config reads this on load.
process.env.WP_BASE_URL ??= 'http://localhost:8891';

const baseConfig = require( '@wordpress/scripts/config/playwright.config.js' );

module.exports = defineConfig( {
	...baseConfig,
	testDir: './tests/e2e',
} );
