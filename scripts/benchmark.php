<?php
/**
 * Style Engine benchmark. Run with:
 * npm run wp-env run cli wp eval-file wp-content/plugins/webora-blocks/scripts/benchmark.php
 *
 * @package WeboraBlocks
 */

use Webora\Blocks\StyleEngine\Schema;
use Webora\Blocks\StyleEngine\Stylesheet;
use Webora\Blocks\Rendering\Renderer;

/**
 * Builds nested container markup: $count top-level sections, three levels deep.
 * Half of the blocks repeat a shared style, half are unique.
 *
 * @param int $count Number of top-level containers.
 */
function webora_blocks_benchmark_content( int $count ): string {
	$html = '';
	for ( $i = 0; $i < $count; $i++ ) {
		$padding = 0 === $i % 2 ? '24px' : ( 10 + $i ) . 'px';
		$outer   = wp_json_encode( array( 'wbStyle' => array( 'version' => 1, 'values' => array( 'display' => array( 'desktop' => 'grid' ), 'gridTemplateColumns' => array( 'desktop' => 'repeat(3, 1fr)', 'mobile' => '1fr' ), 'padding' => array( 'desktop' => array( 'top' => $padding ) ) ) ) ) );
		$inner   = wp_json_encode( array( 'wbStyle' => array( 'version' => 1, 'values' => array( 'display' => array( 'desktop' => 'flex' ), 'gap' => array( 'desktop' => array( 'row' => '8px' ) ) ) ) ) );
		$leaf    = '<!-- wp:paragraph --><p>Item</p><!-- /wp:paragraph -->';
		$level3  = '<!-- wp:webora/container ' . $inner . ' --><div class="wp-block-webora-container">' . $leaf . '</div><!-- /wp:webora/container -->';
		$level2  = '<!-- wp:webora/container ' . $inner . ' --><div class="wp-block-webora-container">' . $level3 . $level3 . '</div><!-- /wp:webora/container -->';
		$html   .= '<!-- wp:webora/container ' . $outer . ' --><div class="wp-block-webora-container">' . $level2 . $level2 . '</div><!-- /wp:webora/container -->';
	}
	return $html;
}

$webora_blocks_content = webora_blocks_benchmark_content( 40 );
$webora_blocks_blocks  = substr_count( $webora_blocks_content, '<!-- wp:webora/container ' );
$webora_blocks_runs    = array();
$webora_blocks_css     = '';

for ( $webora_blocks_i = 0; $webora_blocks_i < 10; $webora_blocks_i++ ) {
	wp_cache_flush();
	$webora_blocks_stylesheet = new Stylesheet( Schema::get() );
	$webora_blocks_renderer   = new Renderer( $webora_blocks_stylesheet );
	$webora_blocks_start      = microtime( true );
	foreach ( parse_blocks( $webora_blocks_content ) as $webora_blocks_block ) {
		$webora_blocks_walk = static function ( array $block ) use ( &$webora_blocks_walk, $webora_blocks_renderer ) {
			foreach ( $block['innerBlocks'] as $inner ) {
				$webora_blocks_walk( $inner );
			}
			if ( 'webora/container' === $block['blockName'] ) {
				$webora_blocks_renderer->render( $block['attrs'], '<div class="wp-block-webora-container"></div>' );
			}
		};
		$webora_blocks_walk( $webora_blocks_block );
	}
	$webora_blocks_runs[] = ( microtime( true ) - $webora_blocks_start ) * 1000;
	$webora_blocks_css    = $webora_blocks_stylesheet->pending_css();
}
sort( $webora_blocks_runs );

$webora_blocks_post_id = wp_insert_post( array( 'post_title' => 'Webora benchmark', 'post_content' => $webora_blocks_content, 'post_status' => 'publish' ) );
$webora_blocks_start   = microtime( true );
do_blocks( $webora_blocks_content );
$webora_blocks_full_ms = ( microtime( true ) - $webora_blocks_start ) * 1000;

WP_CLI::line(
	wp_json_encode(
		array(
			'wordpress'               => get_bloginfo( 'version' ),
			'php'                     => PHP_VERSION,
			'container_blocks'        => $webora_blocks_blocks,
			'unique_rules'            => substr_count( $webora_blocks_css, '{' ) - substr_count( $webora_blocks_css, '@media' ),
			'generated_css_bytes'     => strlen( $webora_blocks_css ),
			'style_engine_median_ms'  => round( $webora_blocks_runs[5], 2 ),
			'do_blocks_ms'            => round( $webora_blocks_full_ms, 2 ),
			'post_url'                => get_permalink( $webora_blocks_post_id ),
		),
		JSON_PRETTY_PRINT
	)
);
