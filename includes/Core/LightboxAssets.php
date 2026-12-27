<?php
/**
 * Front-end assets of the lightbox.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Core;

use const Webora\Blocks\PLUGIN_DIR;
use const Webora\Blocks\PLUGIN_FILE;

defined( 'ABSPATH' ) || exit;

/**
 * Loads the lightbox script, styles and translated labels only when a
 * rendered image has a lightbox trigger.
 */
final class LightboxAssets {

	const HANDLE = 'webora-blocks-lightbox';

	/**
	 * Enqueues the assets once per request.
	 */
	public static function enqueue(): void {
		if ( wp_script_is( self::HANDLE, 'enqueued' ) ) {
			return;
		}
		$file = PLUGIN_DIR . '/build/lightbox/index.asset.php';
		if ( ! file_exists( $file ) ) {
			return;
		}
		$asset = require $file;
		wp_enqueue_script(
			self::HANDLE,
			plugins_url( 'build/lightbox/index.js', PLUGIN_FILE ),
			$asset['dependencies'],
			$asset['version'],
			array( 'strategy' => 'defer' )
		);
		wp_add_inline_script(
			self::HANDLE,
			'window.weboraBlocksLightbox = ' . wp_json_encode( array( 'labels' => self::labels() ) ) . ';',
			'before'
		);
		wp_enqueue_style(
			self::HANDLE,
			plugins_url( 'build/lightbox/style-index.css', PLUGIN_FILE ),
			array(),
			$asset['version']
		);
	}

	/**
	 * Translated labels of the lightbox window.
	 *
	 * @return array<string, string>
	 */
	public static function labels(): array {
		return array(
			'viewer'   => __( 'Image viewer', 'webora-blocks' ),
			'close'    => __( 'Close', 'webora-blocks' ),
			'previous' => __( 'Previous image', 'webora-blocks' ),
			'next'     => __( 'Next image', 'webora-blocks' ),
			/* translators: 1: number of the current image, 2: number of images. */
			'counter'  => __( '%1$d / %2$d', 'webora-blocks' ),
		);
	}
}
