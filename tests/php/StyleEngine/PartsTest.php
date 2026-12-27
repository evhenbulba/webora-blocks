<?php

use Webora\Blocks\StyleEngine\Parts;

class PartsTest extends WP_UnitTestCase {

	public function tear_down(): void {
		if ( WP_Block_Type_Registry::get_instance()->is_registered( 'webora-test/parts' ) ) {
			unregister_block_type( 'webora-test/parts' );
		}
		Parts::reset();
		parent::tear_down();
	}

	public function test_keeps_valid_parts_and_states(): void {
		$this->assertSame(
			array(
				'tab' => array(
					'selector' => ' > .list > .tab',
					'states'   => array( 'active' => ' > .list > .tab[aria-selected="true"]' ),
				),
			),
			Parts::normalize(
				array(
					'tab' => array(
						'label'    => 'Tabs',
						'selector' => ' > .list > .tab',
						'states'   => array(
							'active' => ' > .list > .tab[aria-selected="true"]',
							'Bad'    => ' > .tab',
						),
						'panels'   => array( 'typography' ),
					),
				)
			)
		);
	}

	/**
	 * @dataProvider data_unsafe_selectors
	 *
	 * @param mixed $selector Selector.
	 */
	public function test_rejects_unsafe_part_selectors( $selector ): void {
		$this->assertSame( array(), Parts::normalize( array( 'x' => array( 'selector' => $selector ) ) ) );
		$this->assertSame(
			array(),
			Parts::normalize(
				array(
					'x' => array(
						'selector' => ' > .x',
						'states'   => array( 'hover' => $selector ),
					),
				)
			)['x']['states']
		);
	}

	public static function data_unsafe_selectors(): array {
		return array(
			'list'      => array( ' > .a, body' ),
			'block'     => array( ' > .a{color:red}' ),
			'statement' => array( ' > .a;' ),
			'tag'       => array( ' </style>' ),
			'escape'    => array( ' > .\\61' ),
			'empty'     => array( '   ' ),
			'not text'  => array( array( '.a' ) ),
		);
	}

	public function test_rejects_bad_part_names(): void {
		$this->assertSame(
			array(),
			Parts::normalize(
				array(
					'Header' => array( 'selector' => ' > .h' ),
					0        => array( 'selector' => ' > .h' ),
				)
			)
		);
		$this->assertSame( array(), Parts::normalize( 'nope' ) );
	}

	public function test_reads_parts_of_a_registered_block(): void {
		register_block_type(
			'webora-test/parts',
			array( 'supports' => array( 'webora' => array( 'parts' => array( 'header' => array( 'selector' => ' > .h' ) ) ) ) )
		);
		$this->assertSame(
			array(
				'header' => array(
					'selector' => ' > .h',
					'states'   => array(),
				),
			),
			Parts::for_block( 'webora-test/parts' )
		);
		$this->assertSame( array(), Parts::for_block( 'webora-test/missing' ) );
	}
}
