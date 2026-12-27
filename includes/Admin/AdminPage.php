<?php
/**
 * Plugin settings screens.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Admin;

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\DesignSystem\Tokens;
use Webora\Blocks\Icons\CustomIcons;
use Webora\Blocks\StylePresets\Presets;
use const Webora\Blocks\PLUGIN_DIR;
use const Webora\Blocks\PLUGIN_FILE;

defined( 'ABSPATH' ) || exit;

/**
 * Registers the Webora Blocks menu and loads the settings app on its pages only.
 */
final class AdminPage {

	const SLUG          = 'webora-blocks';
	const PRESETS_SLUG  = 'webora-blocks-presets';
	const TRANSFER_SLUG = 'webora-blocks-transfer';
	const HOOK          = 'toplevel_page_webora-blocks';
	const HANDLE        = 'webora-blocks-admin';
	const CAPABILITY    = 'edit_theme_options';

	/**
	 * Screen shown on each plugin page, keyed by page hook. Submenu hooks
	 * depend on the translated menu title, so they come from add_submenu_page().
	 *
	 * @var array<string, string>
	 */
	private $screens = array( self::HOOK => 'design-system' );

	/**
	 * Adds the top-level menu with its Design System and Style Presets pages.
	 */
	public function register_menu(): void {
		add_menu_page(
			__( 'Webora Blocks', 'webora-blocks' ),
			__( 'Webora Blocks', 'webora-blocks' ),
			self::CAPABILITY,
			self::SLUG,
			array( $this, 'render' ),
			'dashicons-layout',
			59
		);
		add_submenu_page(
			self::SLUG,
			__( 'Design System', 'webora-blocks' ),
			__( 'Design System', 'webora-blocks' ),
			self::CAPABILITY,
			self::SLUG,
			array( $this, 'render' )
		);
		$hook = add_submenu_page(
			self::SLUG,
			__( 'Style Presets', 'webora-blocks' ),
			__( 'Style Presets', 'webora-blocks' ),
			self::CAPABILITY,
			self::PRESETS_SLUG,
			array( $this, 'render_presets' )
		);
		if ( $hook ) {
			$this->screens[ $hook ] = 'style-presets';
		}
		$hook = add_submenu_page(
			self::SLUG,
			__( 'Import & Export', 'webora-blocks' ),
			__( 'Import & Export', 'webora-blocks' ),
			self::CAPABILITY,
			self::TRANSFER_SLUG,
			array( $this, 'render_transfer' )
		);
		if ( $hook ) {
			$this->screens[ $hook ] = 'import-export';
		}
	}

	/**
	 * Design System page markup: the React app mounts into the container.
	 */
	public function render(): void {
		echo '<div class="wrap"><div id="webora-blocks-admin" data-screen="design-system"></div></div>';
	}

	/**
	 * Style Presets page markup.
	 */
	public function render_presets(): void {
		echo '<div class="wrap"><div id="webora-blocks-admin" data-screen="style-presets"></div></div>';
	}

	/**
	 * Import & Export page markup.
	 */
	public function render_transfer(): void {
		echo '<div class="wrap"><div id="webora-blocks-admin" data-screen="import-export"></div></div>';
	}

	/**
	 * Loads the app on the plugin pages only, with the data of the page.
	 *
	 * @param string $hook Current admin page hook.
	 */
	public function enqueue( string $hook ): void {
		if ( ! isset( $this->screens[ $hook ] ) ) {
			return;
		}
		$asset_file = PLUGIN_DIR . '/build/admin/index.asset.php';
		if ( ! file_exists( $asset_file ) ) {
			return;
		}
		$asset = require $asset_file;
		wp_enqueue_script(
			self::HANDLE,
			plugins_url( 'build/admin/index.js', PLUGIN_FILE ),
			$asset['dependencies'],
			$asset['version'],
			true
		);
		switch ( $this->screens[ $hook ] ) {
			case 'style-presets':
				$data = array(
					'presets'   => Presets::all(),
					'canManage' => true,
					'blocks'    => Presets::blocks(),
				);
				wp_add_inline_script( self::HANDLE, 'window.weboraBlocksStylePresets = ' . wp_json_encode( $data ) . ';', 'before' );
				break;
			case 'import-export':
				$data = array(
					'counts' => array(
						'tokens'  => array_sum( array_map( 'count', Tokens::get()['tokens'] ) ),
						'presets' => count( Presets::all() ),
						'icons'   => count( CustomIcons::all() ),
					),
					'host'   => (string) wp_parse_url( home_url(), PHP_URL_HOST ),
					'blocks' => Presets::blocks(),
				);
				wp_add_inline_script( self::HANDLE, 'window.weboraBlocksTransfer = ' . wp_json_encode( $data ) . ';', 'before' );
				break;
			default:
				wp_add_inline_script( self::HANDLE, 'window.weboraBlocksDesignTokens = ' . wp_json_encode( Tokens::get() ) . ';', 'before' );
				wp_add_inline_script( self::HANDLE, 'window.weboraBlocksBreakpoints = ' . wp_json_encode( Breakpoints::settings() ) . ';', 'before' );
		}
		wp_set_script_translations( self::HANDLE, 'webora-blocks' );
		wp_enqueue_style(
			self::HANDLE,
			plugins_url( 'build/admin/index.css', PLUGIN_FILE ),
			array( 'wp-components' ),
			$asset['version']
		);
	}
}
