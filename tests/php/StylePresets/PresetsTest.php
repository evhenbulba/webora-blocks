<?php

use Webora\Blocks\StylePresets\Presets;

class PresetsTest extends WP_UnitTestCase {

	public function tear_down(): void {
		delete_option( Presets::OPTION );
		remove_all_filters( 'webora_blocks_style_preset' );
		parent::tear_down();
	}

	private function create( string $name, string $block = 'webora/button', array $style = array() ): array {
		$preset = Presets::create(
			array(
				'name'  => $name,
				'block' => $block,
				'style' => $style,
			)
		);
		$this->assertIsArray( $preset );
		return $preset;
	}

	private function dark(): array {
		return array( 'values' => array( 'color' => array( 'desktop' => '#000000' ) ) );
	}

	public function test_empty_by_default(): void {
		$this->assertSame( array(), Presets::all() );
		$this->assertNull( Presets::find( 'x' ) );
	}

	public function test_create_normalizes_input(): void {
		$preset = $this->create(
			' Primary CTA ',
			'webora/button',
			array(
				'values' => array(
					'color'      => array( 'desktop' => '#ffffff' ),
					'width'      => array( 'desktop' => '12' ),
					'futureProp' => array( 'desktop' => 'x' ),
				),
			)
		);
		$this->assertSame(
			array(
				'id'       => 'primary-cta',
				'name'     => 'Primary CTA',
				'block'    => 'webora/button',
				'revision' => 1,
				'style'    => array(
					'version' => 1,
					'values'  => array( 'color' => array( 'desktop' => '#ffffff' ) ),
				),
			),
			$preset
		);
		$this->assertSame( array( $preset ), Presets::all() );
		$this->assertSame( $preset, Presets::find( 'primary-cta' ) );
	}

	public function test_ids_are_unique_and_names_unique_per_block(): void {
		$this->assertSame( 'primary', $this->create( 'Primary' )['id'] );
		$this->assertSame( 'primary-2', $this->create( 'Primary', 'webora/heading' )['id'] );
		$this->assertSame( 'preset', $this->create( '!!!' )['id'] );

		$taken = Presets::create(
			array(
				'name'  => 'PRIMARY',
				'block' => 'webora/button',
				'style' => array(),
			)
		);
		$this->assertSame( 'webora_invalid_preset', $taken->get_error_code() );
		$this->assertSame( array( 'name' ), array_keys( $taken->get_error_data()['errors'] ) );
	}

	public function test_create_rejects_invalid_input(): void {
		$error = Presets::create(
			array(
				'name'  => '',
				'block' => 'core/paragraph',
				'style' => 'broken',
			)
		);
		$this->assertSame( 400, $error->get_error_data()['status'] );
		$this->assertSame( array( 'block', 'name', 'style' ), array_keys( $error->get_error_data()['errors'] ) );

		$large = Presets::create(
			array(
				'name'  => 'Large',
				'block' => 'webora/button',
				'style' => array( 'values' => array( 'futureProp' => array( 'desktop' => str_repeat( 'a', Presets::MAX_BYTES ) ) ) ),
			)
		);
		$this->assertSame( array( 'style' ), array_keys( $large->get_error_data()['errors'] ) );
		$this->assertSame( array(), Presets::all() );
	}

	public function test_limit(): void {
		$presets = array();
		for ( $i = 0; $i < Presets::LIMIT; $i++ ) {
			$presets[] = array(
				'id'       => 'p' . $i,
				'name'     => 'P' . $i,
				'block'    => 'webora/button',
				'revision' => 1,
				'style'    => array( 'version' => 1 ),
			);
		}
		update_option(
			Presets::OPTION,
			array(
				'version' => 1,
				'presets' => $presets,
			)
		);

		$this->assertSame(
			'webora_presets_limit',
			Presets::create(
				array(
					'name'  => 'One more',
					'block' => 'webora/button',
					'style' => array(),
				)
			)->get_error_code()
		);
		$this->assertSame( 'webora_presets_limit', Presets::duplicate( 'p0' )->get_error_code() );
	}

	public function test_update_checks_revision_and_fields(): void {
		$this->create( 'Primary' );
		$this->create( 'Secondary' );

		$updated = Presets::update(
			'primary',
			array(
				'name'  => 'Main',
				'style' => $this->dark(),
			),
			1
		);
		$this->assertSame( array( 'primary', 'Main', 2 ), array( $updated['id'], $updated['name'], $updated['revision'] ) );
		$this->assertSame( array( 'desktop' => '#000000' ), $updated['style']['values']['color'] );

		$stale = Presets::update( 'primary', array( 'name' => 'Other' ), 1 );
		$this->assertSame( 'webora_preset_conflict', $stale->get_error_code() );
		$this->assertSame( 409, $stale->get_error_data()['status'] );
		$this->assertSame( $updated, $stale->get_error_data()['preset'] );

		$this->assertArrayHasKey( 'name', Presets::update( 'primary', array( 'name' => 'secondary' ), 2 )->get_error_data()['errors'] );
		$this->assertSame( 'webora_preset_not_found', Presets::update( 'missing', array(), 1 )->get_error_code() );
		$this->assertSame( 2, Presets::find( 'primary' )['revision'] );
	}

	public function test_duplicate_copies_style_with_a_free_name(): void {
		$source = $this->create( 'Primary', 'webora/button', $this->dark() );
		$first  = Presets::duplicate( 'primary' );
		$second = Presets::duplicate( 'primary' );

		$this->assertSame( array( 'primary-copy', 'Primary (copy)', 1 ), array( $first['id'], $first['name'], $first['revision'] ) );
		$this->assertSame( array( 'primary-copy-2', 'Primary (copy 2)' ), array( $second['id'], $second['name'] ) );
		$this->assertSame( $source['style'], $second['style'] );
		$this->assertSame( 'Named', Presets::duplicate( 'primary', 'Named' )['name'] );
		$this->assertSame( 'webora_preset_not_found', Presets::duplicate( 'missing' )->get_error_code() );
	}

	public function test_delete_checks_revision(): void {
		$this->create( 'Primary' );
		$this->assertSame( 'webora_preset_conflict', Presets::delete( 'primary', 5 )->get_error_code() );
		$this->assertSame(
			array(
				'deleted' => true,
				'id'      => 'primary',
			),
			Presets::delete( 'primary', 1 )
		);
		$this->assertSame( array(), Presets::all() );
		$this->assertSame( 'webora_preset_not_found', Presets::delete( 'primary', 1 )->get_error_code() );
	}

	public function test_style_for_matches_block_and_applies_filter(): void {
		$preset = $this->create( 'Primary', 'webora/button', $this->dark() );
		$this->assertSame( $preset['style'], Presets::style_for( 'webora/button', 'primary' ) );
		$this->assertNull( Presets::style_for( 'webora/heading', 'primary' ) );
		$this->assertNull( Presets::style_for( 'webora/button', 'missing' ) );
		$this->assertNull( Presets::style_for( 'webora/button', 'Bad Id' ) );
		$this->assertNull( Presets::style_for( 'webora/button', array( 'primary' ) ) );

		add_filter(
			'webora_blocks_style_preset',
			static function ( $style, $id, $block_name ) {
				$style['values']['width'] = array( 'desktop' => 'primary' === $id && 'webora/button' === $block_name ? '50%' : '0' );
				return $style;
			},
			10,
			3
		);
		$this->assertSame( array( 'desktop' => '50%' ), Presets::style_for( 'webora/button', 'primary' )['values']['width'] );
	}

	public function test_supported_blocks(): void {
		$this->assertTrue( Presets::supports( 'webora/button' ) );
		$this->assertFalse( Presets::supports( 'core/paragraph' ) );
		$this->assertFalse( Presets::supports( 'webora/missing' ) );

		$blocks = Presets::blocks();
		$this->assertSame( 'Advanced Button', $blocks['webora/button'] );
		$this->assertCount( 16, $blocks, 'Run `npm run build` after changing block.json.' );
	}

	public function test_write_rereads_the_option_changed_by_another_request(): void {
		global $wpdb;
		$first = $this->create( 'First' );
		$other = array(
			'id'       => 'other',
			'name'     => 'Other',
			'block'    => 'webora/button',
			'revision' => 1,
			'style'    => array( 'version' => 1 ),
		);
		// Another request saves a preset; this request's option cache still holds the old list.
		$wpdb->update(
			$wpdb->options,
			array(
				'option_value' => maybe_serialize(
					array(
						'version' => 1,
						'presets' => array( $first, $other ),
					)
				),
			),
			array( 'option_name' => Presets::OPTION )
		);
		$this->assertCount( 1, Presets::all() );

		$this->create( 'Third' );
		$this->assertSame( array( 'first', 'other', 'third' ), wp_list_pluck( Presets::all(), 'id' ) );
	}

	public function test_public_helpers(): void {
		$this->create( 'Primary' );
		$this->create( 'Primary (2)' );
		$presets = Presets::all();

		$this->assertSame( 'primary-3', Presets::free_id( 'primary', $presets ), '"Primary (2)" already has the id primary-2.' );
		$this->assertSame( 'hero', Presets::free_id( 'hero', $presets ) );
		$this->assertSame( 'Primary (3)', Presets::free_name( 'Primary', 'webora/button', $presets ) );
		$this->assertSame( 'Primary', Presets::free_name( 'Primary', 'webora/heading', $presets ) );
		$this->assertSame( 'Primary', Presets::free_name( 'Primary', 'webora/button', $presets, 'primary' ), 'Only the preset itself uses the name.' );

		$this->assertSame(
			array(
				'version' => 1,
				'values'  => array( 'color' => array( 'desktop' => '#000000' ) ),
			),
			Presets::normalize_style(
				array(
					'values' => array(
						'color' => array( 'desktop' => '#000000' ),
						'width' => array( 'desktop' => '12' ),
					),
				)
			)
		);
		$this->assertNull( Presets::normalize_style( 'broken' ) );
		$this->assertNull( Presets::normalize_style( array( 'values' => array( 'futureProp' => array( 'desktop' => str_repeat( 'a', Presets::MAX_BYTES ) ) ) ) ) );
	}

	public function test_transaction_writes_the_returned_list(): void {
		$result = Presets::transaction(
			static function ( array $presets ) {
				$presets[] = array(
					'id'       => 'manual',
					'name'     => 'Manual',
					'block'    => 'webora/button',
					'revision' => 1,
					'style'    => array( 'version' => 1 ),
				);
				return array( $presets, 'done' );
			}
		);
		$this->assertSame( 'done', $result );
		$this->assertSame( array( 'manual' ), wp_list_pluck( Presets::all(), 'id' ) );

		$error = Presets::transaction(
			static function () {
				return new WP_Error( 'nope' );
			}
		);
		$this->assertSame( 'nope', $error->get_error_code() );
		$this->assertCount( 1, Presets::all() );
	}

	public function test_style_keeps_tokens_and_composite_values_for_rendering(): void {
		$style  = array(
			'values' => array(
				'backgroundColor' => array( 'desktop' => 'var:preset|color|webora-brand' ),
				'padding'         => array(
					'desktop' => array(
						'top'  => 'var:preset|spacing|40',
						'left' => 'bad',
					),
				),
				'transform'       => array( 'desktop' => array( 'rotate' => 10 ) ),
				'width'           => array( 'desktop' => '12' ),
			),
			'states' => array( 'hover' => array( 'color' => array( 'desktop' => 'var:preset|color|webora-ink' ) ) ),
		);
		$preset = $this->create( 'Tokens', 'webora/button', $style );

		$this->assertSame(
			array(
				'version' => 1,
				'values'  => array(
					'padding'         => array( 'desktop' => array( 'top' => 'var:preset|spacing|40' ) ),
					'backgroundColor' => array( 'desktop' => 'var:preset|color|webora-brand' ),
					'transform'       => array( 'desktop' => array( 'rotate' => 10 ) ),
				),
				'states'  => array( 'hover' => array( 'color' => array( 'desktop' => 'var:preset|color|webora-ink' ) ) ),
			),
			$preset['style']
		);
		// What is stored is valid input again, so nothing is lost when the block renders.
		$this->assertEquals( $preset['style'], array( 'version' => 1 ) + ( new \Webora\Blocks\StyleEngine\Sanitizer( \Webora\Blocks\StyleEngine\Schema::get() ) )->filter( $preset['style'] ) );
	}
}
