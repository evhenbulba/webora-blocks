<?php
/**
 * Editor assets.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Core;

use Webora\Blocks\Icons\CustomIcons;
use Webora\Blocks\Patterns\Library;
use Webora\Blocks\StyleEngine\Schema;
use Webora\Blocks\StylePresets\Presets;
use const Webora\Blocks\PLUGIN_DIR;
use const Webora\Blocks\PLUGIN_FILE;

defined( 'ABSPATH' ) || exit;

/**
 * Loads the shared editor bundle. Nothing here runs on the front end.
 */
final class Assets {

	const EDITOR_HANDLE = 'webora-blocks-editor';

	const LIBRARY_HANDLE = 'webora-blocks-library';

	/**
	 * Enqueues the editor bundle and passes the filtered style schema to it.
	 */
	public function enqueue_editor(): void {
		$asset_file = PLUGIN_DIR . '/build/editor/index.asset.php';
		if ( ! file_exists( $asset_file ) ) {
			return;
		}
		$asset = require $asset_file;
		wp_enqueue_script(
			self::EDITOR_HANDLE,
			plugins_url( 'build/editor/index.js', PLUGIN_FILE ),
			$asset['dependencies'],
			$asset['version'],
			false
		);
		wp_add_inline_script(
			self::EDITOR_HANDLE,
			'window.weboraBlocksStyleSchema = ' . wp_json_encode( Schema::get() ) . ';',
			'before'
		);
		wp_add_inline_script(
			self::EDITOR_HANDLE,
			'window.weboraBlocksBaseStyles = ' . wp_json_encode( Schema::base_styles() ) . ';',
			'before'
		);
		wp_add_inline_script(
			self::EDITOR_HANDLE,
			'window.weboraBlocksStylePresets = ' . wp_json_encode(
				array(
					'presets'   => Presets::all(),
					'canManage' => current_user_can( 'edit_theme_options' ),
				)
			) . ';',
			'before'
		);
		wp_add_inline_script(
			self::EDITOR_HANDLE,
			'window.weboraBlocksIconsUrl = ' . wp_json_encode( plugins_url( 'icons/index.json', PLUGIN_FILE ) ) . ';',
			'before'
		);
		wp_add_inline_script(
			self::EDITOR_HANDLE,
			'window.weboraBlocksCustomIcons = ' . wp_json_encode(
				array(
					'icons'     => CustomIcons::all(),
					'canManage' => current_user_can( 'edit_theme_options' ),
				)
			) . ';',
			'before'
		);
		wp_set_script_translations( self::EDITOR_HANDLE, 'webora-blocks' );
		if ( file_exists( PLUGIN_DIR . '/build/editor/index.css' ) ) {
			wp_enqueue_style(
				self::EDITOR_HANDLE,
				plugins_url( 'build/editor/index.css', PLUGIN_FILE ),
				array( 'wp-components' ),
				$asset['version']
			);
		}
	}

	/**
	 * Enqueues the Webora Library window in the post and site editors when
	 * bundled patterns are registered (the webora_blocks_patterns filter may turn them off).
	 */
	public function enqueue_library(): void {
		$asset_file = PLUGIN_DIR . '/build/library/index.asset.php';
		$screen     = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( ! Library::registered_categories() || ! file_exists( $asset_file )
			|| ( $screen && ! in_array( $screen->base, array( 'post', 'site-editor' ), true ) ) ) {
			return;
		}
		$asset = require $asset_file;
		wp_enqueue_script(
			self::LIBRARY_HANDLE,
			plugins_url( 'build/library/index.js', PLUGIN_FILE ),
			$asset['dependencies'],
			$asset['version'],
			false
		);
		wp_set_script_translations( self::LIBRARY_HANDLE, 'webora-blocks' );
		if ( file_exists( PLUGIN_DIR . '/build/library/index.css' ) ) {
			wp_enqueue_style(
				self::LIBRARY_HANDLE,
				plugins_url( 'build/library/index.css', PLUGIN_FILE ),
				array( 'wp-components' ),
				$asset['version']
			);
		}
	}
}
