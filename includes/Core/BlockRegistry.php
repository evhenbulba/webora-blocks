<?php
/**
 * Block registration.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Core;

use Webora\Blocks\Rendering\Renderer;
use const Webora\Blocks\PLUGIN_DIR;

defined( 'ABSPATH' ) || exit;

/**
 * Registers Webora blocks from build/blocks and exposes registration to extensions.
 */
final class BlockRegistry {

	const CATEGORY = 'webora-blocks';

	/**
	 * Renderer shared by all Webora blocks.
	 *
	 * @var Renderer
	 */
	private $renderer;

	/**
	 * Render callbacks of blocks that build their own markup.
	 *
	 * @var array<string, callable>
	 */
	private $dynamic = array();

	/**
	 * Constructor.
	 *
	 * @param Renderer $renderer Renderer.
	 */
	public function __construct( Renderer $renderer ) {
		$this->renderer = $renderer;
	}

	/**
	 * Puts the Webora category first in the block inserter.
	 *
	 * @param array[] $categories Block categories.
	 */
	public static function add_category( array $categories ): array {
		array_unshift(
			$categories,
			array(
				'slug'  => self::CATEGORY,
				'title' => __( 'Webora Blocks', 'webora-blocks' ),
				'icon'  => null,
			)
		);
		return $categories;
	}

	/**
	 * Registers a block that builds its markup in its own render callback
	 * instead of decorating the saved markup. Its inner blocks are not
	 * rendered beforehand (skip_inner_blocks): the callback renders them.
	 *
	 * @param string   $block_name Block name.
	 * @param callable $render     Receives ( array $attributes, string $content, \WP_Block $block ).
	 */
	public function add_dynamic( string $block_name, callable $render ): void {
		$this->dynamic[ $block_name ] = $render;
	}

	/**
	 * Registers bundled blocks, then lets extensions register theirs.
	 */
	public function register_core_blocks(): void {
		$files = glob( PLUGIN_DIR . '/build/blocks/*/block.json' );
		foreach ( is_array( $files ) ? $files : array() as $metadata ) {
			$this->register( dirname( $metadata ) );
		}

		/**
		 * Fires after bundled Webora blocks are registered.
		 *
		 * @param BlockRegistry $registry Registry; call register( $path ) with a block.json directory.
		 */
		do_action( 'webora_blocks_register_blocks', $this );
	}

	/**
	 * Registers one block from a directory containing block.json.
	 *
	 * @param string $path Block directory.
	 */
	public function register( string $path ): ?\WP_Block_Type {
		$metadata = wp_json_file_decode( $path . '/block.json', array( 'associative' => true ) );
		$name     = is_array( $metadata ) && isset( $metadata['name'] ) ? $metadata['name'] : '';
		$registry = \WP_Block_Type_Registry::get_instance();
		if ( '' !== $name && $registry->is_registered( $name ) ) {
			return $registry->get_registered( $name );
		}
		$renderer = $this->renderer;
		$args     = isset( $this->dynamic[ $name ] )
			? array(
				'render_callback'   => $this->dynamic[ $name ],
				'skip_inner_blocks' => true,
			)
			: array(
				'render_callback' => static function ( $attributes, $content, $block = null ) use ( $renderer, $name ) {
					return $renderer->render( (array) $attributes, (string) $content, $name, $block instanceof \WP_Block ? $block : null );
				},
			);
		$block    = register_block_type( $path, $args );
		return $block ? $block : null;
	}
}
