<?php

use Webora\Blocks\Core\LoopMoreAssets;
use Webora\Blocks\Rendering\Loop;

class LoopTest extends WP_UnitTestCase {

	const TITLE = '<!-- wp:webora/heading {"wbDynamic":{"content":{"source":"post-title"}}} --><h2 class="wp-block-webora-heading"></h2><!-- /wp:webora/heading -->';

	/**
	 * Post IDs, oldest first.
	 *
	 * @var int[]
	 */
	private $posts = array();

	/**
	 * Category of posts 1 and 2.
	 *
	 * @var int
	 */
	private $category;

	public function set_up(): void {
		parent::set_up();
		$this->category = self::factory()->category->create( array( 'name' => 'Picked' ) );
		for ( $i = 1; $i <= 5; $i++ ) {
			$this->posts[ $i ] = self::factory()->post->create(
				array(
					'post_title'    => 'Post ' . $i,
					'post_date'     => '2026-01-0' . $i . ' 10:00:00',
					'post_category' => $i <= 2 ? array( $this->category ) : array(),
				)
			);
		}
	}

	public function tear_down(): void {
		unset( $_GET['wb-loop-3'] );
		update_option( 'sticky_posts', array() );
		parent::tear_down();
	}

	private function loop( array $attributes = array(), string $template = self::TITLE, string $wrapper = '<div class="wp-block-webora-loop">' ): string {
		$comment = $attributes ? ' ' . wp_json_encode( $attributes ) : '';
		return do_blocks( '<!-- wp:webora/loop' . $comment . ' -->' . $wrapper . $template . '</div><!-- /wp:webora/loop -->' );
	}

	private function titles( string $html ): array {
		preg_match_all( '#<h2 class="wp-block-webora-heading">(.*?)</h2>#', $html, $matches );
		return $matches[1];
	}

	public function test_is_registered_as_a_self_rendering_block(): void {
		$block = WP_Block_Type_Registry::get_instance()->get_registered( 'webora/loop' );
		$this->assertNotNull( $block, 'Run `npm run build` before PHP tests.' );
		$this->assertTrue( $block->is_dynamic() );
		$this->assertTrue( $block->skip_inner_blocks );
	}

	public function test_renders_the_template_for_each_post(): void {
		$html = $this->loop( array( 'query' => array( 'perPage' => 3 ) ) );
		$this->assertMatchesRegularExpression( '#^<div class="wp-block-webora-loop wb-[0-9a-f]{8}"><div class="wb-loop__item"><h2 class="wp-block-webora-heading">Post 5</h2></div>#', $html );
		$this->assertSame( array( 'Post 5', 'Post 4', 'Post 3' ), $this->titles( $html ) );
		$this->assertStringNotContainsString( 'wb-loop__pagination', $html );
	}

	public function test_keeps_the_saved_wrapper(): void {
		$html = $this->loop( array( 'align' => 'wide' ), self::TITLE, '<div id="news" class="wp-block-webora-loop alignwide is-cards">' );
		$this->assertMatchesRegularExpression( '#^<div id="news" class="wp-block-webora-loop alignwide is-cards wb-[0-9a-f]{8}">#', $html );
	}

	public function test_query_args_are_whitelisted(): void {
		$args = Loop::query_args(
			array(
				'postType' => 'nope',
				'perPage'  => 99,
				'orderBy'  => 'evil',
				'order'    => 'asc',
				'offset'   => 999,
				'author'   => '3',
				'terms'    => array(
					'nope'     => array( 1 ),
					'post_tag' => 'x',
					'category' => array( $this->category, 'x', array( 1 ) ),
				),
			)
		);
		$this->assertSame( 'post', $args['post_type'] );
		$this->assertSame( 24, $args['posts_per_page'] );
		$this->assertSame( 'date', $args['orderby'] );
		$this->assertSame( 'ASC', $args['order'] );
		$this->assertSame( 50, $args['offset'] );
		$this->assertSame( 3, $args['author'] );
		$this->assertSame( 'publish', $args['post_status'] );
		$this->assertFalse( $args['has_password'] );
		$this->assertTrue( $args['no_found_rows'] );
		$this->assertSame(
			array(
				array(
					'taxonomy' => 'category',
					'field'    => 'term_id',
					'terms'    => array( $this->category ),
				),
			),
			$args['tax_query']
		);
		$this->assertSame( 1, Loop::query_args( array( 'perPage' => 0 ) )['posts_per_page'] );
		$this->assertSame( 'page', Loop::query_args( array( 'postType' => 'page' ) )['post_type'] );
		$this->assertSame( 'post', Loop::query_args( array( 'postType' => 'attachment' ) )['post_type'] );
	}

	public function test_filters_by_terms(): void {
		$html = $this->loop( array( 'query' => array( 'terms' => array( 'category' => array( $this->category ) ) ) ) );
		$this->assertSame( array( 'Post 2', 'Post 1' ), $this->titles( $html ) );
	}

	public function test_numbers_pagination_uses_the_page_parameter(): void {
		$_GET['wb-loop-3'] = '2';
		$html              = $this->loop(
			array(
				'queryId'    => 3,
				'pagination' => 'numbers',
				'query'      => array( 'perPage' => 2 ),
			)
		);
		$this->assertSame( array( 'Post 3', 'Post 2' ), $this->titles( $html ) );
		$this->assertStringContainsString( '<nav class="wb-loop__pagination" aria-label="Posts pagination">', $html );
		$this->assertStringContainsString( 'aria-current="page"', $html );
		$this->assertStringContainsString( 'wb-loop-3=3', $html );
	}

	public function test_previous_and_next_links(): void {
		$html = $this->loop(
			array(
				'queryId'    => 3,
				'pagination' => 'prev-next',
				'query'      => array( 'perPage' => 2 ),
			)
		);
		$this->assertStringNotContainsString( 'wb-loop__previous', $html );
		$this->assertMatchesRegularExpression( '#<a class="wb-loop__next" href="[^"]*wb-loop-3=2">Next page</a>#', $html );
	}

	public function test_load_more_links_to_the_next_page(): void {
		$GLOBALS['wp_scripts'] = null;
		$html                  = $this->loop(
			array(
				'queryId'    => 3,
				'pagination' => 'load-more',
				'query'      => array( 'perPage' => 2 ),
			)
		);
		$this->assertMatchesRegularExpression( '#^<div data-wb-loop-id="3" class="wp-block-webora-loop wb-[0-9a-f]{8}">#', $html );
		$this->assertMatchesRegularExpression( '#<nav class="wb-loop__pagination" aria-label="Posts pagination"><a class="wb-loop__more" href="[^"]*wb-loop-3=2">Load more</a></nav>#', $html );
		$this->assertStringContainsString( '<p class="wb-loop__status screen-reader-text" role="status" data-wb-status="%d more posts loaded."></p></div>', $html );
		$this->assertTrue( wp_script_is( LoopMoreAssets::HANDLE, 'enqueued' ), 'Run `npm run build` before PHP tests.' );
	}

	public function test_load_more_is_left_out_on_the_last_page(): void {
		$_GET['wb-loop-3'] = '3';
		$html              = $this->loop(
			array(
				'queryId'    => 3,
				'pagination' => 'load-more',
				'query'      => array( 'perPage' => 2 ),
			)
		);
		$this->assertSame( array( 'Post 1' ), $this->titles( $html ) );
		$this->assertStringNotContainsString( 'wb-loop__pagination', $html );
		$this->assertStringContainsString( 'data-wb-loop-id="3"', $html );
	}

	public function test_load_more_uses_the_button_text(): void {
		$html = $this->loop(
			array(
				'queryId'    => 3,
				'pagination' => 'load-more',
				'moreText'   => ' More <b>posts</b> ',
				'query'      => array( 'perPage' => 2 ),
			)
		);
		$this->assertStringContainsString( '>More &lt;b&gt;posts&lt;/b&gt;</a>', $html );
	}

	public function test_load_more_with_an_inherited_query(): void {
		$this->go_to( get_category_link( $this->category ) );
		$html = $this->loop(
			array(
				'pagination' => 'load-more',
				'query'      => array( 'inherit' => true ),
			)
		);
		$this->assertStringContainsString( 'data-wb-loop-id="inherit"', $html );
		$this->assertStringNotContainsString( 'wb-loop__more', $html );
	}

	public function test_other_pagination_has_no_load_more_markup(): void {
		$GLOBALS['wp_scripts'] = null;
		$html                  = $this->loop(
			array(
				'queryId'    => 3,
				'pagination' => 'numbers',
				'query'      => array( 'perPage' => 2 ),
			)
		);
		$this->assertStringNotContainsString( 'data-wb-loop-id', $html );
		$this->assertStringNotContainsString( 'wb-loop__status', $html );
		$this->assertFalse( wp_script_is( LoopMoreAssets::HANDLE, 'enqueued' ) );
	}

	/**
	 * Block markup of a slider holding a Loop Builder.
	 *
	 * @param array  $attributes Loop attributes.
	 * @param bool   $slide      Wrap the loop in a slide.
	 */
	private function slider( array $attributes, bool $slide = false ): string {
		$loop = '<!-- wp:webora/loop ' . wp_json_encode( $attributes ) . ' --><div class="wp-block-webora-loop">' . self::TITLE . '</div><!-- /wp:webora/loop -->';
		if ( $slide ) {
			$loop = '<!-- wp:webora/slide --><div class="wp-block-webora-slide">' . $loop . '</div><!-- /wp:webora/slide -->';
		}
		return do_blocks( '<!-- wp:webora/slider --><div class="wp-block-webora-slider"><div class="wb-slider__track">' . $loop . '</div></div><!-- /wp:webora/slider -->' );
	}

	public function test_loop_in_slider_renders_slides(): void {
		$html = $this->slider(
			array(
				'queryId'    => 3,
				'pagination' => 'numbers',
				'query'      => array( 'perPage' => 4 ),
			)
		);
		$this->assertSame( 4, preg_match_all( '#<div aria-label="(\d) of 4" aria-roledescription="slide" role="group" class="wp-block-webora-slide wb-loop__item">#', $html, $labels ) );
		$this->assertSame( array( '1', '2', '3', '4' ), $labels[1] );
		$this->assertSame( array( 'Post 5', 'Post 4', 'Post 3', 'Post 2' ), $this->titles( $html ) );
		$this->assertMatchesRegularExpression( '#<div [^>]*class="wb-slider__track"><div [^>]*class="wp-block-webora-slide wb-loop__item"#', $html );
		$this->assertStringNotContainsString( 'wp-block-webora-loop', $html );
		$this->assertStringNotContainsString( 'wb-loop__pagination', $html );
		$this->assertStringContainsString( 'wb-slider__arrow--next', $html );
	}

	public function test_slider_with_one_post_has_no_controls(): void {
		$html = $this->slider( array( 'query' => array( 'perPage' => 1 ) ) );
		$this->assertStringContainsString( 'aria-label="1 of 1"', $html );
		$this->assertStringNotContainsString( 'wb-slider__controls', $html );
		$this->assertStringNotContainsString( 'data-wb-loop', $html );
	}

	public function test_empty_loop_in_slider(): void {
		$html = $this->slider( array( 'query' => array( 'author' => 999 ) ) );
		$this->assertMatchesRegularExpression( '#<div class="wb-slider__track"[^>]*><p class="wb-loop__empty">No posts found.</p></div>#', $html );
		$this->assertStringNotContainsString( 'wb-slider__controls', $html );
	}

	public function test_loop_inside_a_slide_is_a_grid(): void {
		$html = $this->slider( array( 'query' => array( 'perPage' => 2 ) ), true );
		$this->assertMatchesRegularExpression( '#<div class="wp-block-webora-loop wb-[0-9a-f]{8}"><div class="wb-loop__item">#', $html );
		$this->assertStringContainsString( 'aria-label="1 of 1"', $html );
	}

	public function test_offset_counts_in_the_pages(): void {
		$_GET['wb-loop-3'] = '2';
		$html              = $this->loop(
			array(
				'queryId'    => 3,
				'pagination' => 'prev-next',
				'query'      => array(
					'perPage' => 2,
					'offset'  => 1,
				),
			)
		);
		$this->assertSame( array( 'Post 2', 'Post 1' ), $this->titles( $html ) );
		$this->assertStringContainsString( 'wb-loop__previous', $html );
		$this->assertStringNotContainsString( 'wb-loop__next', $html );
	}

	public function test_empty_result_shows_the_text(): void {
		$this->assertStringContainsString(
			'<p class="wb-loop__empty">Nothing yet</p>',
			$this->loop(
				array(
					'emptyText' => 'Nothing yet',
					'query'     => array( 'author' => 999 ),
				)
			)
		);
		$this->assertStringContainsString( '<p class="wb-loop__empty">No posts found.</p>', $this->loop( array( 'query' => array( 'author' => 999 ) ) ) );
	}

	public function test_inherits_the_page_query(): void {
		$this->go_to( get_category_link( $this->category ) );
		$this->assertSame( array( 'Post 2', 'Post 1' ), $this->titles( $this->loop( array( 'query' => array( 'inherit' => true ) ) ) ) );
	}

	public function test_excludes_the_current_post(): void {
		$this->go_to( get_permalink( $this->posts[5] ) );
		$html = $this->loop(
			array(
				'query' => array(
					'perPage'        => 2,
					'excludeCurrent' => true,
				),
			)
		);
		$this->assertSame( array( 'Post 4', 'Post 3' ), $this->titles( $html ) );
	}

	public function test_sticky_posts(): void {
		stick_post( $this->posts[2] );
		$this->assertSame( array( 'Post 2' ), $this->titles( $this->loop( array( 'query' => array( 'sticky' => 'only' ) ) ) ) );
		$this->assertNotContains( 'Post 2', $this->titles( $this->loop( array( 'query' => array( 'sticky' => 'exclude' ) ) ) ) );
	}

	public function test_skips_drafts_and_protected_posts(): void {
		self::factory()->post->create(
			array(
				'post_title'  => 'Draft',
				'post_status' => 'draft',
				'post_date'   => '2026-02-01 10:00:00',
			)
		);
		self::factory()->post->create(
			array(
				'post_title'    => 'Locked',
				'post_password' => 'x',
				'post_date'     => '2026-02-02 10:00:00',
			)
		);
		$this->assertSame( 'Post 5', $this->titles( $this->loop() )[0] );
	}

	public function test_query_args_filter(): void {
		$filter = static function ( array $args ): array {
			$args['posts_per_page'] = 1;
			return $args;
		};
		add_filter( 'webora_blocks_loop_query_args', $filter );
		$html = $this->loop();
		remove_filter( 'webora_blocks_loop_query_args', $filter );
		$this->assertSame( array( 'Post 5' ), $this->titles( $html ) );
	}

	public function test_nested_loop_renders_nothing(): void {
		$inner = '<!-- wp:webora/loop --><div class="wp-block-webora-loop">' . self::TITLE . '</div><!-- /wp:webora/loop -->';
		$html  = $this->loop( array( 'query' => array( 'perPage' => 1 ) ), self::TITLE . $inner );
		$this->assertSame( 1, substr_count( $html, 'wp-block-webora-loop' ) );
		$this->assertSame( array( 'Post 5' ), $this->titles( $html ) );
	}
}
