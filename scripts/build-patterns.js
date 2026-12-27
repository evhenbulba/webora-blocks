/**
 * Regenerates patterns/*.php, patterns/manifest.php and assets/patterns/*.svg from
 * src/patterns. Serializing needs the block registry with the save() functions of
 * src/blocks, so the generator is a Jest test run in write mode.
 */
const { spawnSync } = require( 'child_process' );

const result = spawnSync(
	'npx',
	[ 'wp-scripts', 'test-unit-js', 'tests/js/patterns/generated.test.js' ],
	{
		stdio: 'inherit',
		shell: process.platform === 'win32',
		env: { ...process.env, WEBORA_WRITE_PATTERNS: '1' },
	}
);
process.exit( result.status ?? 1 );
