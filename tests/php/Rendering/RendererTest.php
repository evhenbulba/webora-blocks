<?php

use Webora\Blocks\Rendering\Renderer;
use Webora\Blocks\StyleEngine\Parts;
use Webora\Blocks\StyleEngine\Schema;
use Webora\Blocks\StyleEngine\Stylesheet;
use Webora\Blocks\StylePresets\Presets;

class RendererTest extends WP_UnitTestCase {

	private function renderer(): Renderer {
		return new Renderer( new Stylesheet( Schema::get() ) );
	}

	public function test_adds_style_class_to_first_tag_only(): void {
		$html = $this->renderer()->render(
			array( 'wbStyle' => array( 'values' => array( 'display' => array( 'desktop' => 'grid' ) ) ) ),
			'<section class="wp-block-webora-container"><div class="inner"></div></section>'
		);
		$this->assertMatchesRegularExpression( '/^<section class="wp-block-webora-container wb-[0-9a-f]{8}"><div class="inner"><\/div><\/section>$/', $html );
	}

	public function test_render_keeps_anchor_and_custom_classes(): void {
		$html = $this->renderer()->render(
			array( 'wbStyle' => array( 'values' => array( 'display' => array( 'desktop' => 'flex' ) ) ) ),
			'<div id="hero" class="wp-block-webora-container is-custom"></div>'
		);
		$this->assertMatchesRegularExpression( '/^<div id="hero" class="wp-block-webora-container is-custom wb-[0-9a-f]{8}"><\/div>$/', $html );
	}

	public function test_adds_overlay_class(): void {
		$html = $this->renderer()->render(
			array( 'wbStyle' => array( 'values' => array( 'overlayColor' => array( 'desktop' => '#000' ) ) ) ),
			'<div class="wp-block-webora-container"></div>'
		);
		$this->assertStringContainsString( 'wb-has-overlay', $html );
	}

	public function test_returns_content_unchanged_without_styles(): void {
		$content = '<div class="wp-block-webora-container"></div>';
		$this->assertSame( $content, $this->renderer()->render( array(), $content ) );
		$this->assertSame( $content, $this->renderer()->render( array( 'wbStyle' => 'broken' ), $content ) );
		$this->assertSame( '', $this->renderer()->render( array( 'wbStyle' => array( 'values' => array( 'display' => array( 'desktop' => 'flex' ) ) ) ), '' ) );
	}

	/**
	 * @dataProvider data_hrefs
	 */
	public function test_root_href_is_sanitized( string $href, ?string $expected ): void {
		$html = $this->renderer()->render( array(), '<a class="wp-block-webora-button" href="' . $href . '">Go</a>' );
		$tags = new WP_HTML_Tag_Processor( $html );
		$tags->next_tag();
		$this->assertSame( $expected, $tags->get_attribute( 'href' ) );
	}

	public static function data_hrefs(): array {
		return array(
			'https'              => array( 'https://example.com/?a=1&amp;b=2', 'https://example.com/?a=1&b=2' ),
			'mailto'             => array( 'mailto:hi@example.com', 'mailto:hi@example.com' ),
			'tel'                => array( 'tel:+123', 'tel:+123' ),
			'relative'           => array( '/contact', '/contact' ),
			'query'              => array( '?page=2', '?page=2' ),
			'anchor'             => array( '#top', '#top' ),
			'javascript'         => array( 'javascript:alert(1)', null ),
			'encoded javascript' => array( 'javascript&#58;alert(1)', null ),
			'data'               => array( 'data:text/html,hi', null ),
			'vbscript'           => array( 'vbscript:msgbox', null ),
		);
	}

	public function test_sanitizes_own_nested_links_only(): void {
		$html = $this->renderer()->render(
			array(),
			'<figure class="wp-block-webora-image"><a class="wp-block-webora-image__link" href="javascript:alert(1)"><img src="x.jpg"></a><p><a href="javascript:core()">core</a></p></figure>'
		);
		$this->assertMatchesRegularExpression( '/<a class="wp-block-webora-image__link"\s*><img/', $html );
		$this->assertStringContainsString( 'href="javascript:core()"', $html );
	}

	public function test_applies_the_decorator_of_the_rendered_block(): void {
		$renderer = $this->renderer();
		$renderer->add_decorator(
			'webora/test',
			static function ( string $html, array $attributes ) {
				return $html . '<!--' . $attributes['marker'] . '-->';
			}
		);
		$this->assertSame( '<span></span><!--ok-->', $renderer->render( array( 'marker' => 'ok' ), '<span></span>', 'webora/test' ) );
		$this->assertSame( '<span></span>', $renderer->render( array( 'marker' => 'ok' ), '<span></span>', 'webora/other' ) );
	}

	public function tear_down(): void {
		delete_option( Presets::OPTION );
		parent::tear_down();
	}

	private function dark_button(): void {
		Presets::create(
			array(
				'name'  => 'Dark',
				'block' => 'webora/button',
				'style' => array(
					'values' => array(
						'color'   => array( 'desktop' => '#000000' ),
						'padding' => array( 'desktop' => array( 'top' => '8px' ) ),
					),
				),
			)
		);
	}

	public function test_preset_values_are_merged_under_block_values(): void {
		$this->dark_button();
		$stylesheet = new Stylesheet( Schema::get() );
		$html       = ( new Renderer( $stylesheet ) )->render(
			array(
				'wbPreset' => 'dark',
				'wbStyle'  => array( 'values' => array( 'color' => array( 'desktop' => '#ffffff' ) ) ),
			),
			'<a class="wp-block-webora-button">Go</a>',
			'webora/button'
		);
		$expected = $stylesheet->process(
			array(
				'values' => array(
					'color'   => array( 'desktop' => '#ffffff' ),
					'padding' => array( 'desktop' => array( 'top' => '8px' ) ),
				),
			)
		);
		$this->assertSame( '<a class="wp-block-webora-button ' . $expected['class'] . '">Go</a>', $html );
	}

	public function test_blocks_without_a_usable_preset_are_unchanged(): void {
		Presets::create( array( 'name' => 'Dark', 'block' => 'webora/heading', 'style' => array( 'values' => array( 'color' => array( 'desktop' => '#000000' ) ) ) ) );
		$attributes = array( 'wbStyle' => array( 'values' => array( 'width' => array( 'desktop' => '50%' ) ) ) );
		$content    = '<a class="wp-block-webora-button">Go</a>';
		$plain      = $this->renderer()->render( $attributes, $content, 'webora/button' );

		foreach ( array( '', 'missing', 'dark', 'Bad Id' ) as $id ) {
			$this->assertSame( $plain, $this->renderer()->render( $attributes + array( 'wbPreset' => $id ), $content, 'webora/button' ), $id );
		}
	}

	public function test_changing_a_preset_changes_the_class(): void {
		$this->dark_button();
		$content = '<a class="wp-block-webora-button">Go</a>';
		$before  = $this->renderer()->render( array( 'wbPreset' => 'dark' ), $content, 'webora/button' );
		Presets::update( 'dark', array( 'style' => array( 'values' => array( 'color' => array( 'desktop' => '#111111' ) ) ) ), 1 );
		$after = $this->renderer()->render( array( 'wbPreset' => 'dark' ), $content, 'webora/button' );

		$this->assertMatchesRegularExpression( '/ wb-[0-9a-f]{8}"/', $before );
		$this->assertNotSame( $before, $after );
	}

	public function test_preset_tokens_and_transforms_reach_the_css(): void {
		Presets::create(
			array(
				'name'  => 'Brand',
				'block' => 'webora/button',
				'style' => array(
					'values' => array(
						'backgroundColor' => array( 'desktop' => 'var:preset|color|webora-brand' ),
						'transform'       => array( 'desktop' => array( 'rotate' => 10 ) ),
					),
				),
			)
		);
		$stylesheet = new Stylesheet( Schema::get() );
		( new Renderer( $stylesheet ) )->render( array( 'wbPreset' => 'brand' ), '<a class="wp-block-webora-button">Go</a>', 'webora/button' );

		$this->assertStringContainsString( 'background-color:var(--wp--preset--color--webora-brand)', $stylesheet->pending_css() );
		$this->assertStringContainsString( 'rotate(10deg)', $stylesheet->pending_css() );
	}

	public function test_entrance_adds_the_class_and_assets(): void {
		$GLOBALS['wp_scripts'] = null;
		$GLOBALS['wp_styles']  = null;
		$html = $this->renderer()->render(
			array( 'wbStyle' => array( 'values' => array( 'entrance' => array( 'desktop' => array( 'effect' => 'fade' ) ) ) ) ),
			'<p class="wp-block-webora-text">Hi</p>',
			'webora/text'
		);
		$this->assertStringContainsString( 'wb-has-entrance', $html );
		$this->assertTrue( wp_script_is( \Webora\Blocks\Core\EntranceAssets::HANDLE, 'enqueued' ) );
	}

	public function test_no_entrance_no_assets(): void {
		$GLOBALS['wp_scripts'] = null;
		$GLOBALS['wp_styles']  = null;
		$html = $this->renderer()->render(
			array( 'wbStyle' => array( 'values' => array( 'opacity' => array( 'desktop' => 0.5 ) ) ) ),
			'<p class="wp-block-webora-text">Hi</p>',
			'webora/text'
		);
		$this->assertStringNotContainsString( 'wb-has-entrance', $html );
		$this->assertFalse( wp_script_is( \Webora\Blocks\Core\EntranceAssets::HANDLE, 'enqueued' ) );
		$this->assertFalse( wp_style_is( \Webora\Blocks\Core\EntranceAssets::HANDLE, 'enqueued' ) );
	}

	public function test_decorators_receive_the_block(): void {
		$renderer = $this->renderer();
		$received = null;
		$renderer->add_decorator(
			'webora/text',
			static function ( string $html, array $attributes, $block = null ) use ( &$received ) {
				$received = $block;
				return $html . '!';
			}
		);
		$renderer->add_decorator(
			'webora/heading',
			static function ( string $html ): string {
				return $html . '?';
			}
		);
		$block = new WP_Block(
			array(
				'blockName'    => 'webora/text',
				'attrs'        => array(),
				'innerBlocks'  => array(),
				'innerHTML'    => '',
				'innerContent' => array(),
			)
		);

		$this->assertSame( '<p>A</p>!', $renderer->render( array(), '<p>A</p>', 'webora/text', $block ) );
		$this->assertSame( $block, $received );
		$this->assertSame( '<h2>B</h2>?', $renderer->render( array(), '<h2>B</h2>', 'webora/heading' ) );
	}

	public function test_compiles_the_parts_of_the_block_type(): void {
		register_block_type(
			'webora-test/parts',
			array(
				'supports' => array(
					'webora' => array(
						'parts' => array(
							'header' => array(
								'selector' => ' > .h',
								'states'   => array( 'open' => '[open] > .h' ),
							),
						),
					),
				),
			)
		);
		Parts::reset();
		$stylesheet = new Stylesheet( Schema::get() );
		$html       = ( new Renderer( $stylesheet ) )->render(
			array( 'wbStyle' => array( 'parts' => array( 'header' => array( 'states' => array( 'open' => array( 'color' => array( 'desktop' => '#ff0000' ) ) ) ) ) ) ),
			'<details class="x"><summary class="h">Q</summary></details>',
			'webora-test/parts'
		);
		unregister_block_type( 'webora-test/parts' );
		Parts::reset();

		$this->assertMatchesRegularExpression( '/class="x wb-[0-9a-f]{8}"/', $html );
		preg_match( '/wb-[0-9a-f]{8}/', $html, $class );
		$this->assertStringContainsString( '.' . $class[0] . '[open] > .h{color:#ff0000;}', $stylesheet->pending_css() );
	}
}
