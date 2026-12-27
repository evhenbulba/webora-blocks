<?php
/**
 * PHPUnit bootstrap for Webora Blocks.
 *
 * @package WeboraBlocks
 */

$webora_blocks_tests_dir = getenv( 'WP_TESTS_DIR' );
if ( ! $webora_blocks_tests_dir ) {
	$webora_blocks_tests_dir = '/wordpress-phpunit';
}

define( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH', dirname( __DIR__, 2 ) . '/vendor/yoast/phpunit-polyfills' );

// wp-env's wp-tests-config.php shares the database and the wp_ table prefix with
// the tests site used by the E2E tests; installing the test suite would wipe that
// site (posts, options, user preferences). The config reads the prefix from here.
if ( false === getenv( 'WORDPRESS_TABLE_PREFIX' ) ) {
	putenv( 'WORDPRESS_TABLE_PREFIX=wptests_' );
}

require_once $webora_blocks_tests_dir . '/includes/functions.php';

// WP-CLI is not loaded in PHPUnit; DesignTransfer\Cli talks to these doubles.
if ( ! class_exists( 'WP_CLI' ) ) {
	require __DIR__ . '/stubs/wp-cli.php';
}

tests_add_filter(
	'muplugins_loaded',
	static function () {
		require dirname( __DIR__, 2 ) . '/webora-blocks.php';
	}
);

require $webora_blocks_tests_dir . '/includes/bootstrap.php';
