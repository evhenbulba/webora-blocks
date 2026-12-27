<?php

use Webora\Blocks\Rendering\Accordion;
use Webora\Blocks\Rendering\FaqSchema;

class AccordionBlockTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		Accordion::reset();
		FaqSchema::reset();
	}

	public function tear_down(): void {
		Accordion::reset();
		FaqSchema::reset();
		parent::tear_down();
	}

	public function test_blocks_are_registered_with_their_parts(): void {
		$registry  = WP_Block_Type_Registry::get_instance();
		$accordion = $registry->get_registered( 'webora/accordion' );
		$this->assertNotNull( $accordion, 'Run `npm run build` before PHP tests.' );
		$this->assertTrue( $accordion->is_dynamic() );
		$this->assertSame( array( 'item', 'header', 'icon', 'content' ), array_keys( $accordion->supports['webora']['parts'] ) );
		$this->assertTrue( $registry->get_registered( 'webora/accordion-item' )->is_dynamic() );
	}

	public function test_renders_icons_and_names_from_the_accordion_settings(): void {
		$item = static function ( string $title, bool $open = false ): string {
			return '<!-- wp:webora/accordion-item' . ( $open ? ' {"open":true}' : '' ) . ' --><details' . ( $open ? ' open' : '' ) . ' class="wp-block-webora-accordion-item"><summary class="wp-block-webora-accordion-item__header"><span class="wp-block-webora-accordion-item__title">' . $title . '</span></summary><div class="wp-block-webora-accordion-item__content"><p>' . $title . '!</p></div></details><!-- /wp:webora/accordion-item -->';
		};
		$html = do_blocks(
			'<!-- wp:webora/accordion {"icon":"plus","iconPosition":"start","faq":true} --><div class="wp-block-webora-accordion">'
			. $item( 'One', true ) . $item( 'Two', true )
			. '</div><!-- /wp:webora/accordion -->'
		);
		$this->assertSame( 2, substr_count( $html, 'name="wb-accordion-1"' ) );
		$this->assertSame( 1, preg_match_all( '/<details[^>]*\sopen[\s>]/', $html ) );
		$this->assertSame( 2, substr_count( $html, '__header"><span class="wb-accordion__icon wb-accordion__icon--plus" aria-hidden="true"><svg' ) );
		$this->assertSame( array( 'One', 'Two' ), wp_list_pluck( FaqSchema::data()['mainEntity'], 'name' ) );
	}
}
