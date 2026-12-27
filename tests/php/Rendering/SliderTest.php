<?php

use Webora\Blocks\Rendering\Slider;
use const Webora\Blocks\PLUGIN_DIR;

class SliderTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		Slider::reset();
		// Other tests replace wp_scripts, which drops the view script
		// registered with the block on init: register it again.
		$GLOBALS['wp_scripts'] = null;
		$metadata              = wp_json_file_decode( PLUGIN_DIR . '/build/blocks/slider/block.json', array( 'associative' => true ) );
		$metadata['file']      = wp_normalize_path( PLUGIN_DIR . '/build/blocks/slider/block.json' );
		register_block_script_handle( $metadata, 'viewScript' );
	}

	public function tear_down(): void {
		Slider::reset();
		parent::tear_down();
	}

	/**
	 * Block markup of a slider.
	 *
	 * @param int    $count Number of slides.
	 * @param array  $attrs Slider attributes.
	 * @param string $inner Content of the first slide.
	 */
	private function markup( int $count, array $attrs = array(), string $inner = '<p>A</p>' ): string {
		$slides = '';
		for ( $index = 0; $index < $count; $index++ ) {
			$slides .= '<!-- wp:webora/slide --><div class="wp-block-webora-slide">' . ( 0 === $index ? $inner : '<p>B</p>' ) . '</div><!-- /wp:webora/slide -->';
		}
		$json = $attrs ? ' ' . wp_json_encode( $attrs ) : '';
		$id   = isset( $attrs['anchor'] ) ? ' id="' . $attrs['anchor'] . '"' : '';
		return '<!-- wp:webora/slider' . $json . ' --><div class="wp-block-webora-slider"' . $id . '><div class="wb-slider__track">' . $slides . '</div></div><!-- /wp:webora/slider -->';
	}

	/**
	 * Renders a slider through WordPress so inner blocks and view scripts work.
	 *
	 * @param int    $count Number of slides.
	 * @param array  $attrs Slider attributes.
	 * @param string $inner Content of the first slide.
	 */
	private function render( int $count, array $attrs = array(), string $inner = '<p>A</p>' ): string {
		return do_blocks( $this->markup( $count, $attrs, $inner ) );
	}

	/**
	 * Attributes of every tag with a class, in document order.
	 *
	 * @param string $html       Rendered markup.
	 * @param string $class_name Class name.
	 * @param array  $names      Attribute names.
	 */
	private function attributes( string $html, string $class_name, array $names ): array {
		$tags  = new WP_HTML_Tag_Processor( $html );
		$found = array();
		while ( $tags->next_tag( array( 'class_name' => $class_name ) ) ) {
			$values = array();
			foreach ( $names as $name ) {
				$values[ $name ] = $tags->get_attribute( $name );
			}
			$found[] = $values;
		}
		return $found;
	}

	public function test_blocks_are_registered(): void {
		$slider = WP_Block_Type_Registry::get_instance()->get_registered( 'webora/slider' );
		$this->assertNotNull( $slider, 'Run `npm run build` before PHP tests.' );
		$this->assertSame( array( 'slide', 'arrow', 'dot' ), array_keys( $slider->supports['webora']['parts'] ) );
		$this->assertContains( 'webora-slider-view-script', $slider->view_script_handles );
		$this->assertNotNull( WP_Block_Type_Registry::get_instance()->get_registered( 'webora/slide' ) );
	}

	public function test_adds_carousel_roles_and_slide_labels(): void {
		$html = $this->render( 3 );
		$this->assertSame(
			array(
				array(
					'role'                 => 'region',
					'aria-roledescription' => 'carousel',
					'aria-label'           => 'Carousel',
				),
			),
			$this->attributes( $html, 'wp-block-webora-slider', array( 'role', 'aria-roledescription', 'aria-label' ) )
		);
		$this->assertSame(
			array(
				array(
					'id'        => 'wb-slider-1-track',
					'tabindex'  => '0',
					'aria-live' => 'polite',
				),
			),
			$this->attributes( $html, 'wb-slider__track', array( 'id', 'tabindex', 'aria-live' ) )
		);
		$this->assertSame(
			array(
				array(
					'role'                 => 'group',
					'aria-roledescription' => 'slide',
					'aria-label'           => '1 of 3',
				),
				array(
					'role'                 => 'group',
					'aria-roledescription' => 'slide',
					'aria-label'           => '2 of 3',
				),
				array(
					'role'                 => 'group',
					'aria-roledescription' => 'slide',
					'aria-label'           => '3 of 3',
				),
			),
			$this->attributes( $html, 'wp-block-webora-slide', array( 'role', 'aria-roledescription', 'aria-label' ) )
		);
		$this->assertTrue( wp_script_is( 'webora-slider-view-script', 'enqueued' ), 'Run `npm run build` before PHP tests.' );

		Slider::reset();
		$html = $this->render( 2, array( 'label' => 'Reviews "<b>"' ) );
		$this->assertSame( 'Reviews "<b>"', $this->attributes( $html, 'wp-block-webora-slider', array( 'aria-label' ) )[0]['aria-label'] );
		$this->assertStringContainsString( 'aria-label="Reviews &quot;&lt;b&gt;&quot;"', $html );
	}

	public function test_controls_follow_the_settings(): void {
		$html = $this->render( 3 );
		$this->assertMatchesRegularExpression(
			'/^wp-block-webora-slider wb-[0-9a-f]{8} wb-slider--arrows-sides$/',
			$this->attributes( $html, 'wp-block-webora-slider', array( 'class' ) )[0]['class']
		);
		$this->assertSame(
			array(
				array(
					'aria-controls' => 'wb-slider-1-track',
					'aria-label'    => 'Previous slide',
				),
				array(
					'aria-controls' => 'wb-slider-1-track',
					'aria-label'    => 'Next slide',
				),
			),
			$this->attributes( $html, 'wb-slider__arrow', array( 'aria-controls', 'aria-label' ) )
		);
		$this->assertSame( array( array( 'data-wb-label' => 'Go to slide %d' ) ), $this->attributes( $html, 'wb-slider__dots', array( 'data-wb-label' ) ) );
		$this->assertStringNotContainsString( 'wb-slider__pause', $html );
		$this->assertSame(
			array(
				array(
					'data-wb-loop'     => true,
					'data-wb-autoplay' => null,
				),
			),
			$this->attributes( $html, 'wp-block-webora-slider', array( 'data-wb-loop', 'data-wb-autoplay' ) )
		);
		$this->assertMatchesRegularExpression( '#</div><div class="wb-slider__controls">.*</div></div>$#s', trim( $html ) );

		$html = $this->render( 3, array( 'arrows' => 'none' ) );
		$this->assertStringNotContainsString( 'wb-slider__arrow', $html );
		$this->assertStringNotContainsString( 'wb-slider--arrows-', $html );

		$html = $this->render( 3, array( 'arrows' => 'below' ) );
		$this->assertStringContainsString( 'wb-slider--arrows-below', $html );

		$html = $this->render( 3, array( 'dots' => false ) );
		$this->assertStringNotContainsString( 'wb-slider__dots', $html );

		$html = $this->render( 3, array( 'loop' => false ) );
		$this->assertStringNotContainsString( 'data-wb-loop', $html );

		$html = $this->render(
			3,
			array(
				'autoplay' => true,
				'interval' => 3000,
			)
		);
		$this->assertSame( '3000', $this->attributes( $html, 'wp-block-webora-slider', array( 'data-wb-autoplay' ) )[0]['data-wb-autoplay'] );
		$this->assertSame( 'off', $this->attributes( $html, 'wb-slider__track', array( 'aria-live' ) )[0]['aria-live'] );
		$this->assertSame(
			array(
				array(
					'aria-label'         => 'Pause',
					'data-wb-play-label' => 'Play',
				),
			),
			$this->attributes( $html, 'wb-slider__pause', array( 'aria-label', 'data-wb-play-label' ) )
		);
		$this->assertStringContainsString( '<span class="wb-slider__icon wb-slider__icon--pause"><svg', $html );
		$this->assertStringContainsString( '<span class="wb-slider__icon wb-slider__icon--play"><svg', $html );

		foreach ( array(
			500   => '2000',
			60000 => '15000',
		) as $interval => $expected ) {
			$html = $this->render(
				3,
				array(
					'autoplay' => true,
					'interval' => $interval,
				)
			);
			$this->assertSame( $expected, $this->attributes( $html, 'wp-block-webora-slider', array( 'data-wb-autoplay' ) )[0]['data-wb-autoplay'] );
		}
	}

	public function test_one_slide_has_no_controls(): void {
		$html = $this->render( 1, array( 'autoplay' => true ) );
		$this->assertStringNotContainsString( 'wb-slider__controls', $html );
		$this->assertStringNotContainsString( 'data-wb-autoplay', $html );
		$this->assertStringNotContainsString( 'data-wb-loop', $html );
		$this->assertStringContainsString( 'aria-label="1 of 1"', $html );
	}

	public function test_anchor_names_the_track(): void {
		$html = $this->render( 2, array( 'anchor' => 'reviews' ) );
		$this->assertSame( 'reviews-track', $this->attributes( $html, 'wb-slider__track', array( 'id' ) )[0]['id'] );
		$this->assertStringContainsString( 'aria-controls="reviews-track"', $html );
	}

	public function test_nested_slider_is_left_alone(): void {
		$inner = $this->markup( 2, array(), '<p>I</p>' );
		$html  = $this->render( 3, array(), $inner );
		$this->assertSame(
			array(
				array( 'id' => 'wb-slider-2-track' ),
				array( 'id' => 'wb-slider-1-track' ),
			),
			$this->attributes( $html, 'wb-slider__track', array( 'id' ) ),
			'The inner slider renders first.'
		);
		$this->assertSame(
			array( '1 of 3', '1 of 2', '2 of 2', '2 of 3', '3 of 3' ),
			array_column( $this->attributes( $html, 'wp-block-webora-slide', array( 'aria-label' ) ), 'aria-label' )
		);
		$this->assertSame( 2, substr_count( $html, 'class="wb-slider__controls"' ) );
		$this->assertSame( 2, substr_count( $html, 'aria-controls="wb-slider-1-track"' ) );
	}

	public function test_pages_without_sliders_load_no_script(): void {
		do_blocks( '<!-- wp:webora/text --><p class="wp-block-webora-text">A</p><!-- /wp:webora/text -->' );
		$this->assertFalse( wp_script_is( 'webora-slider-view-script', 'enqueued' ) );
	}
}
