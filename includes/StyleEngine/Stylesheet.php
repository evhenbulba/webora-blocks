<?php
/**
 * Collects compiled block CSS for the current request.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\StyleEngine;

use const Webora\Blocks\VERSION;

defined( 'ABSPATH' ) || exit;

/**
 * Turns wbStyle attributes into hashed classes and queues their CSS.
 *
 * CSS is printed through our own inline style handles rather than the core
 * style engine store, because core filters declarations through
 * safecss_filter_attr(), which drops display, opacity, order and rgb() colors.
 */
final class Stylesheet {

	const CACHE_GROUP = 'webora_blocks';

	/**
	 * Style schema.
	 *
	 * @var array
	 */
	private $schema;

	/**
	 * Migrator.
	 *
	 * @var Migrator
	 */
	private $migrator;

	/**
	 * Sanitizer.
	 *
	 * @var Sanitizer
	 */
	private $sanitizer;

	/**
	 * Compiler.
	 *
	 * @var Compiler
	 */
	private $compiler;

	/**
	 * Merger.
	 *
	 * @var Merger
	 */
	private $merger;

	/**
	 * Base styles keyed by block name.
	 *
	 * @var array
	 */
	private $base_styles;

	/**
	 * Whether base styles are already queued.
	 *
	 * @var bool
	 */
	private $base_added = false;

	/**
	 * Hashes already queued during this request.
	 *
	 * @var array<string, bool>
	 */
	private $queued = array();

	/**
	 * CSS waiting for the next flush.
	 *
	 * @var string
	 */
	private $pending = '';

	/**
	 * Number of flushes that produced a handle.
	 *
	 * @var int
	 */
	private $flushes = 0;

	/**
	 * Constructor.
	 *
	 * @param array $schema      Style schema.
	 * @param array $base_styles Base styles keyed by block name.
	 */
	public function __construct( array $schema, array $base_styles = array() ) {
		$this->schema      = $schema;
		$this->base_styles = $base_styles;
		$this->migrator    = new Migrator( (int) $schema['version'] );
		$this->sanitizer   = new Sanitizer( $schema );
		$this->compiler    = new Compiler( $schema );
		$this->merger      = new Merger( $schema );
	}

	/**
	 * Processes a raw wbStyle attribute.
	 *
	 * @param array $style Raw attribute.
	 * @param array $parts Parts of the block, from Parts::normalize().
	 * @return array{class: string, has_overlay: bool, has_entrance: bool}|null
	 */
	public function process( array $style, array $parts = array() ): ?array {
		$normalized = $this->sanitizer->sanitize( $this->migrator->migrate( $style ), $parts );
		if ( ! $normalized ) {
			return null;
		}
		$hash  = $this->hash( $normalized, $parts );
		$class = 'wb-' . $hash;
		if ( ! isset( $this->queued[ $hash ] ) ) {
			$this->queued[ $hash ] = true;
			$css                   = wp_cache_get( $hash, self::CACHE_GROUP );
			if ( false === $css ) {
				$css = Compiler::to_css( $this->compiler->compile( $normalized, '.' . $class, $parts ) );
				wp_cache_set( $hash, $css, self::CACHE_GROUP );
			}
			$this->pending .= $css;
		}
		return array(
			'class'        => $class,
			'has_overlay'  => $this->has_overlay( $normalized ),
			'has_entrance' => isset( $normalized['values']['entrance'] ),
		);
	}

	/**
	 * Puts a block's own wbStyle over a preset style. Both are migrated first.
	 *
	 * @param array $preset Preset style.
	 * @param array $style  Raw block attribute.
	 */
	public function merge( array $preset, array $style ): array {
		return $this->merger->merge( $this->migrator->migrate( $preset ), $this->migrator->migrate( $style ) );
	}

	/**
	 * Content hash of normalized values and everything that affects output.
	 * Part declarations count only when the style has parts, so styles
	 * without parts keep their hashes.
	 *
	 * @param array $normalized Normalized values.
	 * @param array $parts      Parts of the block.
	 */
	public function hash( array $normalized, array $parts = array() ): string {
		$input = array( $normalized, $this->schema['compilerVersion'], $this->schema['version'], $this->schema['breakpoints'] );
		if ( ! empty( $normalized['parts'] ) ) {
			$input[] = array_intersect_key( $parts, $normalized['parts'] );
		}
		return substr( md5( (string) wp_json_encode( $input ) ), 0, 8 );
	}

	/**
	 * Compiles a block's base styles for a root selector. Each rule uses
	 * `:root :where(root + modifier)`: as strong as theme global styles but
	 * printed after them, and weaker than nothing a user sets later.
	 *
	 * @param string $block_name Block name.
	 * @param string $root       Root selector.
	 */
	public function base_css( string $block_name, string $root ): string {
		$css     = '';
		$entries = $this->base_styles[ $block_name ] ?? array();
		foreach ( is_array( $entries ) ? $entries : array() as $entry ) {
			if ( ! is_array( $entry ) || ! isset( $entry['modifier'], $entry['style'] ) || ! is_string( $entry['modifier'] ) || ! is_array( $entry['style'] ) ) {
				continue;
			}
			if ( ! preg_match( '/^(\.[a-z0-9-]+)*$/D', $entry['modifier'] ) ) {
				continue;
			}
			$selector = ':root :where(' . $root . $entry['modifier'] . ')';
			$css     .= Compiler::to_css( $this->compiler->compile( $this->sanitizer->sanitize( $entry['style'] ), $selector ) );
		}
		return $css;
	}

	/**
	 * Queues the base styles of all blocks once per request. Called before the
	 * first block's rules: a user rule is shared by every block with the same
	 * hash, so base styles must precede all user rules, not only their block's.
	 */
	public function add_base(): void {
		if ( $this->base_added ) {
			return;
		}
		$this->base_added = true;
		foreach ( array_keys( $this->base_styles ) as $block_name ) {
			$this->pending .= $this->base_css( (string) $block_name, '.' . wp_get_block_default_classname( (string) $block_name ) );
		}
	}

	/**
	 * CSS queued since the last flush.
	 */
	public function pending_css(): string {
		return $this->pending;
	}

	/**
	 * Prints pending CSS through a new inline style handle.
	 * Hooked to wp_enqueue_scripts (head) and wp_footer (late styles).
	 */
	public function flush(): void {
		if ( '' === $this->pending ) {
			return;
		}
		$handle = 'webora-blocks-styles-' . ( ++$this->flushes );
		wp_register_style( $handle, false, array(), VERSION );
		wp_add_inline_style( $handle, $this->pending );
		wp_enqueue_style( $handle );
		$this->pending = '';
	}

	/**
	 * Whether any property targets the ::before overlay.
	 *
	 * @param array $normalized Normalized values.
	 */
	private function has_overlay( array $normalized ): bool {
		$groups = array_merge( array( $normalized['values'] ?? array() ), array_values( $normalized['states'] ?? array() ) );
		foreach ( $groups as $group ) {
			foreach ( array_keys( $group ) as $name ) {
				if ( '::before' === ( $this->schema['properties'][ $name ]['target'] ?? '' ) ) {
					return true;
				}
			}
		}
		return false;
	}
}
