<?php

use Webora\Blocks\Patterns\Library;
use const Webora\Blocks\PLUGIN_DIR;
use const Webora\Blocks\PLUGIN_FILE;

class LibraryTest extends WP_UnitTestCase {

	const ALLOWED = array( 'webora/accordion', 'webora/accordion-item', 'webora/button', 'webora/container', 'webora/gallery', 'webora/heading', 'webora/icon', 'webora/image', 'webora/loop', 'webora/slide', 'webora/slider', 'webora/tab', 'webora/tabs', 'webora/text' );

	public function tear_down(): void {
		$this->reregister();
		parent::tear_down();
	}

	/**
	 * Unregisters Webora patterns and categories, then registers them again
	 * with an optional webora_blocks_patterns filter.
	 */
	private function reregister( ?callable $filter = null ): array {
		$patterns = WP_Block_Patterns_Registry::get_instance();
		foreach ( $patterns->get_all_registered() as $pattern ) {
			if ( 0 === strpos( $pattern['name'], Library::PREFIX ) ) {
				$patterns->unregister( $pattern['name'] );
			}
		}
		$categories = WP_Block_Pattern_Categories_Registry::get_instance();
		foreach ( array_keys( Library::categories() ) as $category ) {
			if ( $categories->is_registered( $category ) ) {
				$categories->unregister( $category );
			}
		}
		remove_all_filters( 'webora_blocks_patterns' );
		if ( $filter ) {
			add_filter( 'webora_blocks_patterns', $filter );
		}
		return Library::register();
	}

	private function pattern( string $slug ): ?array {
		return WP_Block_Patterns_Registry::get_instance()->get_registered( Library::PREFIX . $slug );
	}

	private function block_names( array $blocks ): array {
		$names = array();
		foreach ( $blocks as $block ) {
			if ( null !== $block['blockName'] ) {
				$names[] = $block['blockName'];
			}
			$names = array_merge( $names, $this->block_names( $block['innerBlocks'] ) );
		}
		return $names;
	}

	public function test_registers_bundled_patterns_with_their_categories(): void {
		$manifest = Library::patterns();
		$this->assertNotEmpty( $manifest );
		foreach ( $manifest as $slug => $args ) {
			$pattern = $this->pattern( $slug );
			$this->assertNotNull( $pattern, $slug );
			$this->assertSame( $args['title'], $pattern['title'] );
			$this->assertSame( PLUGIN_DIR . '/patterns/' . $slug . '.php', $pattern['filePath'] );
			foreach ( $args['categories'] as $category ) {
				$this->assertArrayHasKey( $category, Library::categories(), $slug );
				$this->assertTrue( WP_Block_Pattern_Categories_Registry::get_instance()->is_registered( $category ) );
			}
		}
		$this->assertSame( 'Webora: Hero', WP_Block_Pattern_Categories_Registry::get_instance()->get_registered( 'webora-hero' )['label'] );
	}

	public function test_patterns_use_only_bundled_blocks_and_assets(): void {
		foreach ( Library::patterns() as $slug => $args ) {
			$content = $this->pattern( $slug )['content'];
			$this->assertStringNotContainsString( '<?php', $content, $slug );
			$names = array_values( array_unique( $this->block_names( parse_blocks( $content ) ) ) );
			sort( $names );
			$this->assertSame( $args['blocks'], $names, $slug );
			$this->assertSame( array(), array_diff( $names, self::ALLOWED ), $slug );

			preg_match_all( '#(?:src|href)="([^"]*)"|"url":"([^"]*)"#', $content, $matches, PREG_SET_ORDER );
			foreach ( $matches as $match ) {
				$url = '' !== $match[1] ? $match[1] : $match[2];
				if ( in_array( $url, array( '#' ), true ) || 0 === strpos( $url, 'mailto:' ) || 0 === strpos( $url, 'tel:' ) ) {
					continue;
				}
				$this->assertStringStartsWith( Library::asset( '' ), $url, $slug );
				$this->assertFileExists( PLUGIN_DIR . '/assets/patterns/' . basename( $url ), $slug );
			}
			preg_match_all( '#<img [^>]*>#', $content, $images );
			foreach ( $images[0] as $img ) {
				$this->assertMatchesRegularExpression( '# alt="[^"]*"#', $img, $slug );
			}
		}
	}

	public function test_every_pattern_renders_with_webora_styles(): void {
		foreach ( Library::patterns() as $slug => $args ) {
			$html = do_blocks( $this->pattern( $slug )['content'] );
			$this->assertMatchesRegularExpression( '#class="[^"]*\bwb-[0-9a-f]{8}\b#', $html, $slug );
		}
	}

	public function test_pages_are_offered_for_new_pages(): void {
		foreach ( Library::patterns() as $slug => $args ) {
			$pattern = $this->pattern( $slug );
			if ( in_array( 'webora-pages', $args['categories'], true ) ) {
				$this->assertSame( array( 'page' ), $pattern['postTypes'], $slug );
				$this->assertSame( array( 'core/post-content' ), $pattern['blockTypes'], $slug );
			} else {
				$this->assertArrayNotHasKey( 'postTypes', $pattern, $slug );
			}
		}
	}

	public function test_filter_removes_a_pattern(): void {
		$this->reregister(
			static function ( array $patterns ): array {
				unset( $patterns['hero-centered'] );
				return $patterns;
			}
		);
		$this->assertNull( $this->pattern( 'hero-centered' ) );
	}

	public function test_empty_filter_turns_the_library_off(): void {
		$this->assertSame( array(), $this->reregister( '__return_empty_array' ) );
		$this->assertSame( array(), Library::registered_categories() );
		$this->assertFalse( WP_Block_Pattern_Categories_Registry::get_instance()->is_registered( 'webora-hero' ) );
		foreach ( WP_Block_Patterns_Registry::get_instance()->get_all_registered() as $pattern ) {
			$this->assertStringStartsNotWith( Library::PREFIX, $pattern['name'] );
		}
	}

	public function test_pattern_with_a_missing_block_is_skipped(): void {
		$this->setExpectedIncorrectUsage( 'Webora\Blocks\Patterns\Library::register' );
		$this->reregister(
			static function ( array $patterns ): array {
				$patterns['broken'] = array(
					'title'      => 'Broken',
					'categories' => array( 'webora-hero' ),
					'blocks'     => array( 'webora/missing' ),
					'filePath'   => PLUGIN_DIR . '/patterns/hero-centered.php',
				);
				return $patterns;
			}
		);
		$this->assertNull( $this->pattern( 'broken' ) );
		$this->assertNotNull( $this->pattern( 'hero-centered' ) );
	}

	public function test_json_text_keeps_block_comments_intact(): void {
		$text = 'Yearly -- "save" <b>&</b> \\';
		$json = Library::json_text( $text );
		$this->assertStringNotContainsString( '--', $json );
		$this->assertStringNotContainsString( '<', $json );
		$this->assertSame( $text, json_decode( '"' . $json . '"' ) );
		$this->assertSame( 'Monthly', Library::json_text( 'Monthly' ) );
		// The pattern files print it through wp_kses_post().
		$this->assertSame( $json, wp_kses_post( $json ) );
	}

	public function test_asset_points_into_the_plugin(): void {
		$this->assertSame( plugins_url( 'assets/patterns/hero.svg', PLUGIN_FILE ), Library::asset( '../hero.svg' ) );
	}
}
