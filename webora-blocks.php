<?php
/**
 * Plugin Name:       Webora Blocks
 * Plugin URI:        https://github.com/evhenbulba/webora-blocks
 * Description:       Responsive layout and design blocks for the block editor, with a site-wide design system.
 * Version:           1.0.0
 * Requires at least: 6.6
 * Requires PHP:      7.4
 * Author:            Webora
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       webora-blocks
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks;

defined( 'ABSPATH' ) || exit;

const VERSION     = '1.0.0';
const PLUGIN_FILE = __FILE__;
const PLUGIN_DIR  = __DIR__;

spl_autoload_register(
	static function ( $class_name ) {
		$prefix = __NAMESPACE__ . '\\';
		if ( 0 !== strpos( $class_name, $prefix ) ) {
			return;
		}
		$path = __DIR__ . '/includes/' . str_replace( '\\', '/', substr( $class_name, strlen( $prefix ) ) ) . '.php';
		if ( is_readable( $path ) ) {
			require $path;
		}
	}
);

add_action( 'plugins_loaded', array( Core\Plugin::class, 'boot' ) );

if ( defined( 'WP_CLI' ) && WP_CLI ) {
	\WP_CLI::add_command( 'webora-blocks design', DesignTransfer\Cli::class );
}
