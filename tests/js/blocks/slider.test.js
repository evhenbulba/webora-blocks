/**
 * WordPress dependencies
 */
import {
	createBlock,
	registerBlockType,
	serialize,
	unregisterBlockType,
} from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import slider from '../../../src/blocks/slider/settings';
import slide from '../../../src/blocks/slide/settings';
import text from '../../../src/blocks/text/settings';

describe( 'webora/slider', () => {
	beforeAll( () => {
		registerBlockType( text.metadata, text.settings );
		registerBlockType( slider.metadata, slider.settings );
		registerBlockType( slide.metadata, slide.settings );
	} );
	afterAll( () => {
		unregisterBlockType( 'webora/slide' );
		unregisterBlockType( 'webora/slider' );
		unregisterBlockType( 'webora/text' );
	} );

	it( 'saves the track with slides and no controls', () => {
		const html = serialize(
			createBlock( 'webora/slider', {}, [
				createBlock( 'webora/slide', {}, [
					createBlock( 'webora/text', { content: 'A' } ),
				] ),
				createBlock( 'webora/slide', {}, [
					createBlock( 'webora/text', { content: 'B' } ),
				] ),
			] )
		);
		expect( html ).toContain(
			'<!-- wp:webora/slider -->\n<div class="wp-block-webora-slider"><div class="wb-slider__track"><!-- wp:webora/slide -->\n<div class="wp-block-webora-slide">'
		);
		expect( html ).not.toContain( 'wb-slider__controls' );
		expect( html ).not.toContain( 'button' );
	} );

	it( 'keeps only changed settings in the block comment', () => {
		const html = serialize(
			createBlock( 'webora/slider', { autoplay: true, label: 'Reviews' } )
		);
		expect( html ).toContain(
			'<!-- wp:webora/slider {"label":"Reviews","autoplay":true} -->'
		);
	} );

	it( 'declares the slide, arrow and dot parts', () => {
		const { parts } = slider.metadata.supports.webora;
		expect( Object.keys( parts ) ).toEqual( [ 'slide', 'arrow', 'dot' ] );
		expect( parts.slide.selector ).toBe(
			' > .wb-slider__track > .wp-block-webora-slide'
		);
		expect( parts.dot.states.active ).toBe(
			' .wb-slider__dot[aria-current="true"]'
		);
		expect( parts.dot.panels ).toContain( 'size' );
	} );

	it( 'shows three slides per view on desktop by default', () => {
		expect(
			slider.metadata.attributes.wbStyle.default.values.slidesPerView
		).toEqual( { desktop: 3, tablet: 2, mobile: 1 } );
	} );
} );
