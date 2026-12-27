<?php
/**
 * Loop Builder rendering.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Rendering;

use Webora\Blocks\Core\LoopMoreAssets;

defined( 'ABSPATH' ) || exit;

/**
 * Render callback of webora/loop: runs the query and renders the template
 * (the inner blocks) once per post with the post in the block context, as
 * core/post-template does.
 */
final class Loop {

	const DEFAULT_QUERY = array(
		'inherit'        => false,
		'postType'       => 'post',
		'perPage'        => 6,
		'orderBy'        => 'date',
		'order'          => 'desc',
		'terms'          => array(),
		'author'         => 0,
		'offset'         => 0,
		'excludeCurrent' => false,
		'sticky'         => 'ignore',
	);

	const ORDER_BY     = array( 'date', 'modified', 'title', 'menu_order', 'rand', 'comment_count' );
	const PAGINATION   = array( 'none', 'numbers', 'prev-next', 'load-more' );
	const PER_PAGE_MAX = 24;
	const OFFSET_MAX   = 50;

	/**
	 * Renderer for the style class of the wrapper.
	 *
	 * @var Renderer
	 */
	private $renderer;

	/**
	 * Loops being rendered: a loop inside a template renders nothing.
	 *
	 * @var int
	 */
	private static $depth = 0;

	/**
	 * Constructor.
	 *
	 * @param Renderer $renderer Renderer.
	 */
	public function __construct( Renderer $renderer ) {
		$this->renderer = $renderer;
	}

	/**
	 * Render callback.
	 *
	 * @param array          $attributes Block attributes.
	 * @param string         $content    Empty: inner blocks are skipped.
	 * @param \WP_Block|null $block      Block instance.
	 */
	public function render( $attributes, $content, $block = null ): string {
		if ( ! $block instanceof \WP_Block || self::$depth > 0 ) {
			return '';
		}
		$attributes = (array) $attributes;
		$slides     = ! empty( $block->context['webora/asSlides'] );
		$query      = array_merge( self::DEFAULT_QUERY, isset( $attributes['query'] ) && is_array( $attributes['query'] ) ? $attributes['query'] : array() );
		// In a slider the slider navigates: one page, no pagination.
		$pagination = ! $slides && in_array( $attributes['pagination'] ?? '', self::PAGINATION, true ) ? $attributes['pagination'] : 'none';
		$inherit    = ! empty( $query['inherit'] );
		$key        = 'wb-loop-' . absint( $attributes['queryId'] ?? 0 );

		if ( $inherit ) {
			global $wp_query;
			$posts = clone $wp_query;
			$page  = max( 1, (int) get_query_var( 'paged' ) );
			$pages = (int) $posts->max_num_pages;
		} else {
			$page = self::page( $key );
			/**
			 * Filters the WP_Query arguments of a Loop Builder.
			 *
			 * @param array     $args       Query arguments.
			 * @param array     $attributes Block attributes.
			 * @param \WP_Block $block      Block instance.
			 */
			$args   = apply_filters( 'webora_blocks_loop_query_args', self::query_args( $query, $page, 'none' !== $pagination ), $attributes, $block );
			$posts  = new \WP_Query( $args );
			$offset = min( self::OFFSET_MAX, max( 0, (int) $query['offset'] ) );
			$pages  = (int) ceil( max( 0, (int) $posts->found_posts - $offset ) / max( 1, (int) $posts->get( 'posts_per_page' ) ) );
		}

		++self::$depth;
		$items = '';
		while ( $posts->have_posts() ) {
			$posts->the_post();
			$items .= '<div class="' . ( $slides ? 'wp-block-webora-slide wb-loop__item' : 'wb-loop__item' ) . '">' . self::render_item( $block, (int) get_the_ID(), (string) get_post_type() ) . '</div>';
		}
		wp_reset_postdata();
		--self::$depth;

		if ( '' === $items ) {
			$text  = isset( $attributes['emptyText'] ) && is_string( $attributes['emptyText'] ) ? trim( $attributes['emptyText'] ) : '';
			$items = '<p class="wb-loop__empty">' . esc_html( '' !== $text ? $text : __( 'No posts found.', 'webora-blocks' ) ) . '</p>';
		} else {
			$more   = isset( $attributes['moreText'] ) && is_string( $attributes['moreText'] ) ? trim( $attributes['moreText'] ) : '';
			$items .= self::pagination( $pagination, $inherit, $key, $page, $pages, $more );
			if ( 'load-more' === $pagination ) {
				$items .= sprintf(
					'<p class="wb-loop__status screen-reader-text" role="status" data-wb-status="%s"></p>',
					/* translators: %d: number of posts. Keep %d as is. */
					esc_attr( __( '%d more posts loaded.', 'webora-blocks' ) )
				);
				LoopMoreAssets::enqueue();
			}
		}
		if ( $slides ) {
			// The cards are the slides of the track: no wrapper, no layout.
			return $items;
		}
		$html = $this->renderer->render( $attributes, self::wrap( $block, $items ), 'webora/loop', $block );
		if ( 'load-more' !== $pagination ) {
			return $html;
		}
		// The script finds this loop on the next page by this id.
		$tags = new \WP_HTML_Tag_Processor( $html );
		if ( $tags->next_tag() ) {
			$tags->set_attribute( 'data-wb-loop-id', $inherit ? 'inherit' : (string) absint( $attributes['queryId'] ?? 0 ) );
		}
		return $tags->get_updated_html();
	}

	/**
	 * render_block_context filter: a Loop Builder placed right in a slider
	 * renders its posts as the slides.
	 *
	 * @param array          $context      Block context.
	 * @param array          $parsed_block Block being rendered.
	 * @param \WP_Block|null $parent_block Parent block.
	 */
	public static function slides_context( $context, $parsed_block, $parent_block = null ) {
		if ( 'webora/loop' === ( $parsed_block['blockName'] ?? '' ) ) {
			$context                    = (array) $context;
			$context['webora/asSlides'] = $parent_block instanceof \WP_Block && 'webora/slider' === $parent_block->name;
		}
		return $context;
	}

	/**
	 * WP_Query arguments from the query attribute, through allowlists.
	 *
	 * @param array $query    Query attribute.
	 * @param int   $page     Page number.
	 * @param bool  $paginate Whether the total is needed.
	 */
	public static function query_args( array $query, int $page = 1, bool $paginate = false ): array {
		$query    = array_merge( self::DEFAULT_QUERY, $query );
		$types    = array_diff(
			get_post_types(
				array(
					'public'       => true,
					'show_in_rest' => true,
				)
			),
			array( 'attachment' )
		);
		$type     = is_string( $query['postType'] ) && in_array( $query['postType'], $types, true ) ? $query['postType'] : 'post';
		$per_page = min( self::PER_PAGE_MAX, max( 1, (int) $query['perPage'] ) );
		$offset   = min( self::OFFSET_MAX, max( 0, (int) $query['offset'] ) );
		$args     = array(
			'post_type'           => $type,
			'post_status'         => 'publish',
			'has_password'        => false,
			'ignore_sticky_posts' => true,
			'posts_per_page'      => $per_page,
			'offset'              => $offset + ( max( 1, $page ) - 1 ) * $per_page,
			'orderby'             => in_array( $query['orderBy'], self::ORDER_BY, true ) ? $query['orderBy'] : 'date',
			'order'               => 'asc' === $query['order'] ? 'ASC' : 'DESC',
			'no_found_rows'       => ! $paginate,
		);
		if ( (int) $query['author'] > 0 ) {
			$args['author'] = (int) $query['author'];
		}
		$tax_query = self::tax_query( $type, $query['terms'] );
		if ( $tax_query ) {
			$args['tax_query'] = $tax_query; // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query -- Terms chosen by the author.
		}
		$exclude = array();
		if ( ! empty( $query['excludeCurrent'] ) && is_singular() ) {
			$exclude[] = get_queried_object_id();
		}
		$sticky = array_map( 'intval', (array) get_option( 'sticky_posts', array() ) );
		if ( 'exclude' === $query['sticky'] ) {
			$exclude = array_merge( $exclude, $sticky );
		} elseif ( 'only' === $query['sticky'] ) {
			$args['post__in'] = $sticky ? $sticky : array( 0 );
		}
		if ( $exclude ) {
			$args['post__not_in'] = array_values( array_unique( $exclude ) ); // phpcs:ignore WordPressVIPMinimum.Performance.WPQueryParams.PostNotIn_post__not_in -- Few IDs.
		}
		return $args;
	}

	/**
	 * Tax query: posts with one of the terms of each taxonomy.
	 *
	 * @param string $type  Post type.
	 * @param mixed  $terms Term IDs keyed by taxonomy.
	 */
	private static function tax_query( string $type, $terms ): array {
		$tax_query = array();
		foreach ( is_array( $terms ) ? $terms : array() as $taxonomy => $ids ) {
			if ( ! is_string( $taxonomy ) || ! is_array( $ids ) || ! taxonomy_exists( $taxonomy ) || ! is_object_in_taxonomy( $type, $taxonomy ) || ! is_taxonomy_viewable( $taxonomy ) ) {
				continue;
			}
			$ids = array_values( array_unique( array_filter( array_map( 'absint', array_filter( $ids, 'is_numeric' ) ) ) ) );
			if ( $ids ) {
				$tax_query[] = array(
					'taxonomy' => $taxonomy,
					'field'    => 'term_id',
					'terms'    => $ids,
				);
			}
		}
		if ( count( $tax_query ) > 1 ) {
			$tax_query['relation'] = 'AND';
		}
		return $tax_query;
	}

	/**
	 * Current page of a loop from its own parameter.
	 *
	 * @param string $key Query parameter.
	 */
	private static function page( string $key ): int {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- A public page number.
		$value = isset( $_GET[ $key ] ) ? sanitize_text_field( wp_unslash( $_GET[ $key ] ) ) : '';
		return max( 1, absint( $value ) );
	}

	/**
	 * Renders the inner blocks for one post.
	 *
	 * @param \WP_Block $block     Loop block.
	 * @param int       $post_id   Post ID.
	 * @param string    $post_type Post type.
	 */
	private static function render_item( \WP_Block $block, int $post_id, string $post_type ): string {
		$instance = $block->parsed_block;
		// A name of no registered block: no render callback, no block supports.
		$instance['blockName'] = 'core/null';
		// Only the inner blocks: the saved wrapper is left out.
		$instance['innerContent'] = array_map(
			static function ( $chunk ) {
				return is_string( $chunk ) ? '' : $chunk;
			},
			$instance['innerContent']
		);

		$context = static function ( $context ) use ( $post_id, $post_type ) {
			$context['postId']   = $post_id;
			$context['postType'] = $post_type;
			return $context;
		};
		add_filter( 'render_block_context', $context, 1 );
		$html = ( new \WP_Block( $instance ) )->render( array( 'dynamic' => false ) );
		remove_filter( 'render_block_context', $context, 1 );
		return $html;
	}

	/**
	 * The saved wrapper (id, classes, alignment) around the items.
	 *
	 * @param \WP_Block $block Loop block.
	 * @param string    $items Items markup.
	 */
	private static function wrap( \WP_Block $block, string $items ): string {
		$saved = isset( $block->parsed_block['innerHTML'] ) ? trim( (string) $block->parsed_block['innerHTML'] ) : '';
		if ( ! preg_match( '#^(<div\b[^>]*>)\s*</div>$#D', $saved, $match ) ) {
			$match = array( '', '<div class="wp-block-webora-loop">' );
		}
		return $match[1] . $items . '</div>';
	}

	/**
	 * Pagination links.
	 *
	 * @param string $type    none, numbers, prev-next or load-more.
	 * @param bool   $inherit Whether the page query is used.
	 * @param string $key     Page parameter of the loop.
	 * @param int    $page    Current page.
	 * @param int    $pages   Number of pages.
	 * @param string $more    Text of the "Load more" link; empty for the default.
	 */
	private static function pagination( string $type, bool $inherit, string $key, int $page, int $pages, string $more = '' ): string {
		if ( 'none' === $type || $pages < 2 ) {
			return '';
		}
		$link = static function ( int $number ) use ( $inherit, $key ): string {
			if ( $inherit ) {
				return get_pagenum_link( $number, false );
			}
			return 1 === $number ? remove_query_arg( $key ) : add_query_arg( $key, $number );
		};
		if ( 'numbers' === $type ) {
			$links = (string) paginate_links(
				array(
					'base'      => str_replace( '999999999', '%#%', $link( 999999999 ) ),
					'format'    => '',
					'current'   => $page,
					'total'     => $pages,
					'prev_next' => false,
				)
			);
		} elseif ( 'load-more' === $type ) {
			if ( $page >= $pages ) {
				return '';
			}
			$links = '<a class="wb-loop__more" href="' . esc_url( $link( $page + 1 ) ) . '">' . esc_html( '' !== $more ? $more : __( 'Load more', 'webora-blocks' ) ) . '</a>';
		} else {
			$links = '';
			if ( $page > 1 ) {
				$links .= '<a class="wb-loop__previous" href="' . esc_url( $link( $page - 1 ) ) . '">' . esc_html__( 'Previous page', 'webora-blocks' ) . '</a>';
			}
			if ( $page < $pages ) {
				$links .= '<a class="wb-loop__next" href="' . esc_url( $link( $page + 1 ) ) . '">' . esc_html__( 'Next page', 'webora-blocks' ) . '</a>';
			}
		}
		return '<nav class="wb-loop__pagination" aria-label="' . esc_attr__( 'Posts pagination', 'webora-blocks' ) . '">' . $links . '</nav>';
	}
}
