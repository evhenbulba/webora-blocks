const defaultConfig = require( '@wordpress/scripts/config/jest-unit.config.js' );

const babelTransform = Object.values( defaultConfig.transform )[ 0 ];

module.exports = {
	...defaultConfig,
	// Several @wordpress/* dependencies ship ESM-only code (including .mjs),
	// so node_modules is transformed as well.
	transform: { '\\.m?[jt]sx?$': babelTransform },
	transformIgnorePatterns: [],
	setupFilesAfterEnv: [ '<rootDir>/tests/js/setup.js' ],
};
