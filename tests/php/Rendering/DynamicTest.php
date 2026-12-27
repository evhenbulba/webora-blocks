<?php

use Webora\Blocks\Rendering\Dynamic;

class DynamicTest extends WP_UnitTestCase {

	/**
	 * Post the blocks read outside a loop.
	 *
	 * @var int
	 */
	private $post_id;

	public function set_up(): void {
		parent::set_up();
		$this->post_id = self::factory()->post->create(
			array(
				'post_title'   => 'Hello <em>World</em>',
				'post_excerpt' => 'One two three four five',
				'post_date'    => '2026-03-04 10:00:00',
				'post_author'  => self::factory()->user->create( array( 'display_name' => 'Ann Author' ) ),
			)
		);
		$this->use_post( $this->post_id );
	}

	public function tear_down(): void {
		unregister_post_meta( 'post', 'price' );
		unregister_post_meta( 'post', '_secret' );
		unregister_post_meta( 'post', 'hidden' );
		$GLOBALS['post'] = null;
		parent::tear_down();
	}

	private function use_post( int $id ): void {
		$GLOBALS['post'] = get_post( $id );
		setup_postdata( $GLOBALS['post'] );
	}

	private function heading( array $source, string $fallback = 'Static' ): string {
		return do_blocks( '<!-- wp:webora/heading ' . wp_json_encode( array( 'wbDynamic' => array( 'content' => $source ) ) ) . ' --><h2 class="wp-block-webora-heading">' . $fallback . '</h2><!-- /wp:webora/heading -->' );
	}

	public function test_heading_shows_the_post_title(): void {
		$this->assertSame( '<h2 class="wp-block-webora-heading">Hello <em>World</em></h2>', $this->heading( array( 'source' => 'post-title' ) ) );
	}

	public function test_text_sources(): void {
		$this->assertStringContainsString(
			'>One two three…</h2>',
			$this->heading(
				array(
					'source' => 'post-excerpt',
					'length' => 3,
				)
			)
		);
		$this->assertStringContainsString(
			'>2026-03-04</h2>',
			$this->heading(
				array(
					'source' => 'post-date',
					'format' => 'Y-m-d',
				)
			)
		);
		$this->assertStringContainsString( '>Ann Author</h2>', $this->heading( array( 'source' => 'author-name' ) ) );
		$this->assertStringContainsString( '>0</h2>', $this->heading( array( 'source' => 'comments-count' ) ) );

		$term = self::factory()->category->create( array( 'name' => 'News & Notes' ) );
		wp_set_post_categories( $this->post_id, array( $term ) );
		$this->assertStringContainsString(
			'>News &amp; Notes</h2>',
			$this->heading(
				array(
					'source'   => 'post-terms',
					'taxonomy' => 'category',
				)
			)
		);
		$this->assertSame(
			'',
			$this->heading(
				array(
					'source'   => 'post-terms',
					'taxonomy' => 'nope',
				)
			)
		);
	}

	public function test_empty_value_hides_the_block(): void {
		$this->use_post(
			self::factory()->post->create(
				array(
					'post_title'   => 'No excerpt',
					'post_content' => '',
					'post_excerpt' => '',
				)
			)
		);
		$this->assertSame( '', $this->heading( array( 'source' => 'post-excerpt' ) ) );
	}

	public function test_unknown_source_keeps_the_static_markup(): void {
		$this->assertSame( '<h2 class="wp-block-webora-heading">Static</h2>', $this->heading( array( 'source' => 'post-password' ) ) );
	}

	public function test_meta_must_be_registered_for_rest_and_unprotected(): void {
		register_post_meta(
			'post',
			'price',
			array(
				'type'         => 'string',
				'single'       => true,
				'show_in_rest' => true,
			)
		);
		register_post_meta(
			'post',
			'_secret',
			array(
				'type'         => 'string',
				'single'       => true,
				'show_in_rest' => true,
			)
		);
		register_post_meta(
			'post',
			'hidden',
			array(
				'type'   => 'string',
				'single' => true,
			)
		);
		update_post_meta( $this->post_id, 'price', '10 <b>EUR</b>' );
		update_post_meta( $this->post_id, '_secret', 'secret' );
		update_post_meta( $this->post_id, 'hidden', 'hidden' );
		update_post_meta( $this->post_id, 'loose', 'loose' );

		$this->assertStringContainsString(
			'>10 &lt;b&gt;EUR&lt;/b&gt;</h2>',
			$this->heading(
				array(
					'source' => 'post-meta',
					'key'    => 'price',
				)
			)
		);
		foreach ( array( '_secret', 'hidden', 'loose' ) as $key ) {
			$this->assertSame(
				'',
				$this->heading(
					array(
						'source' => 'post-meta',
						'key'    => $key,
					)
				),
				$key
			);
		}
	}

	public function test_private_post_is_not_shown_to_visitors(): void {
		$this->use_post(
			self::factory()->post->create(
				array(
					'post_title'  => 'Private',
					'post_status' => 'private',
				)
			)
		);
		wp_set_current_user( 0 );
		$this->assertSame( '', $this->heading( array( 'source' => 'post-title' ) ) );
	}

	public function test_values_are_escaped(): void {
		$this->use_post(
			self::factory()->post->create(
				array(
					'post_title'   => 'Bad <script>alert(1)</script>',
					'post_excerpt' => '<img src=x onerror=alert(1)> & more',
				)
			)
		);
		$title = $this->heading( array( 'source' => 'post-title' ) );
		$this->assertStringNotContainsString( '<script>', $title );
		$this->assertStringNotContainsString( '<img', $this->heading( array( 'source' => 'post-excerpt' ) ) );
	}

	public function test_button_text_and_link(): void {
		$html = do_blocks( '<!-- wp:webora/button {"wbDynamic":{"text":{"source":"author-name"},"url":{"source":"post-permalink"}}} --><a class="wp-block-webora-button" href="https://example.com/static">Static</a><!-- /wp:webora/button -->' );
		$this->assertSame( '<a class="wp-block-webora-button" href="' . esc_url( get_permalink( $this->post_id ) ) . '">Ann Author</a>', $html );
	}

	public function test_button_without_a_link_value_loses_its_link(): void {
		$html = do_blocks( '<!-- wp:webora/button {"wbDynamic":{"url":{"source":"post-meta","key":"nope"}}} --><a class="wp-block-webora-button" href="https://example.com/static">Static</a><!-- /wp:webora/button -->' );
		$this->assertStringNotContainsString( 'href', $html );
		$this->assertStringEndsWith( '>Static</a>', $html );
	}

	public function test_image_shows_the_featured_image_with_its_link(): void {
		$attachment = self::factory()->attachment->create_upload_object( DIR_TESTDATA . '/images/canola.jpg' );
		update_post_meta( $attachment, '_wp_attachment_image_alt', 'Canola' );
		set_post_thumbnail( $this->post_id, $attachment );

		$html = do_blocks( '<!-- wp:webora/image {"sizeSlug":"medium","className":"is-card","wbDynamic":{"image":{"source":"featured-image"},"url":{"source":"post-permalink"}}} /-->' );
		$src  = wp_get_attachment_image_src( $attachment, 'medium' );
		$this->assertStringStartsWith( '<figure class="wp-block-webora-image is-card"><a class="wp-block-webora-image__link" href="' . esc_url( get_permalink( $this->post_id ) ) . '"><img ', $html );
		$this->assertStringContainsString( 'class="wp-image-' . $attachment . '"', $html );
		$this->assertStringContainsString( 'src="' . esc_url( $src[0] ) . '"', $html );
		$this->assertStringContainsString( 'alt="Canola"', $html );
		$this->assertStringContainsString( 'width="' . $src[1] . '"', $html );
		wp_delete_attachment( $attachment, true );
	}

	public function test_image_replaces_a_static_image_and_keeps_the_link_target(): void {
		$attachment = self::factory()->attachment->create_upload_object( DIR_TESTDATA . '/images/canola.jpg' );
		set_post_thumbnail( $this->post_id, $attachment );
		$html = do_blocks( '<!-- wp:webora/image {"id":5,"wbDynamic":{"image":{"source":"featured-image"},"url":{"source":"post-permalink"}}} --><figure class="wp-block-webora-image"><a class="wp-block-webora-image__link" href="https://example.com" target="_blank" rel="noopener"><img class="wp-image-5" src="https://example.com/old.jpg" alt="Old"/></a></figure><!-- /wp:webora/image -->' );
		$this->assertStringNotContainsString( 'wp-image-5', $html );
		$this->assertStringNotContainsString( 'old.jpg', $html );
		$this->assertStringContainsString( 'target="_blank"', $html );
		$this->assertStringContainsString( 'href="' . esc_url( get_permalink( $this->post_id ) ) . '"', $html );
		$this->assertStringContainsString( 'alt="Hello World"', $html );
		wp_delete_attachment( $attachment, true );
	}

	public function test_image_without_a_featured_image_is_hidden(): void {
		$this->assertSame( '', do_blocks( '<!-- wp:webora/image {"wbDynamic":{"image":{"source":"featured-image"}}} /-->' ) );
	}

	public function test_lightbox_uses_the_dynamic_image(): void {
		$attachment = self::factory()->attachment->create_upload_object( DIR_TESTDATA . '/images/canola.jpg' );
		set_post_thumbnail( $this->post_id, $attachment );
		$html = do_blocks( '<!-- wp:webora/image {"lightbox":true,"wbDynamic":{"image":{"source":"featured-image"}}} /-->' );
		$this->assertStringContainsString( 'data-wb-full="' . esc_url( wp_get_attachment_image_url( $attachment, 'full' ) ) . '"', $html );
		wp_delete_attachment( $attachment, true );
	}

	public function test_container_link_uses_the_dynamic_address_and_heading(): void {
		$html = do_blocks(
			'<!-- wp:webora/container {"wbDynamic":{"url":{"source":"post-permalink"}}} --><div class="wp-block-webora-container">'
			. '<!-- wp:webora/heading {"wbDynamic":{"content":{"source":"post-title"}}} --><h2 class="wp-block-webora-heading"></h2><!-- /wp:webora/heading -->'
			. '</div><!-- /wp:webora/container -->'
		);
		$this->assertStringContainsString( '<a class="wb-container__link" href="' . esc_url( get_permalink( $this->post_id ) ) . '"><span class="screen-reader-text">Hello World</span></a>', $html );
	}

	public function test_block_context_wins_over_the_current_post(): void {
		$other  = self::factory()->post->create( array( 'post_title' => 'From context' ) );
		$block  = new WP_Block(
			array(
				'blockName'    => 'webora/text',
				'attrs'        => array(),
				'innerBlocks'  => array(),
				'innerHTML'    => '',
				'innerContent' => array(),
			),
			array(
				'postId'   => $other,
				'postType' => 'post',
			)
		);
		$result = Dynamic::apply( 'webora/text', array( 'wbDynamic' => array( 'content' => array( 'source' => 'post-title' ) ) ), '<p class="wp-block-webora-text">x</p>', $block );
		$this->assertSame( '<p class="wp-block-webora-text">From context</p>', $result[1] );
	}

	public function test_blocks_without_sources_are_untouched(): void {
		$this->assertSame( array( array(), '<p>x</p>' ), Dynamic::apply( 'webora/text', array(), '<p>x</p>', null ) );
		$this->assertSame( array( array( 'wbDynamic' => array( 'content' => array( 'source' => 'post-title' ) ) ), '<p>x</p>' ), Dynamic::apply( 'webora/spacer', array( 'wbDynamic' => array( 'content' => array( 'source' => 'post-title' ) ) ), '<p>x</p>', null ) );
	}

	public function test_excerpts_include_webora_text_blocks(): void {
		$id = self::factory()->post->create(
			array(
				'post_excerpt' => '',
				'post_content' => '<!-- wp:webora/container --><div class="wp-block-webora-container"><!-- wp:webora/text --><p class="wp-block-webora-text">Written in Webora</p><!-- /wp:webora/text --></div><!-- /wp:webora/container -->',
			)
		);
		$this->assertStringContainsString( 'Written in Webora', get_the_excerpt( $id ) );
	}
}
