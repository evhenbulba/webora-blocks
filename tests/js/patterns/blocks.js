/**
 * WordPress dependencies
 */
import { getBlockType, registerBlockType } from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import container from '../../../src/blocks/container/settings';
import heading from '../../../src/blocks/heading/settings';
import text from '../../../src/blocks/text/settings';
import button from '../../../src/blocks/button/settings';
import icon from '../../../src/blocks/icon/settings';
import image from '../../../src/blocks/image/settings';
import gallery from '../../../src/blocks/gallery/settings';
import loop from '../../../src/blocks/loop/settings';
import accordion from '../../../src/blocks/accordion/settings';
import accordionItem from '../../../src/blocks/accordion-item/settings';
import tabs from '../../../src/blocks/tabs/settings';
import tab from '../../../src/blocks/tab/settings';
import slider from '../../../src/blocks/slider/settings';
import slide from '../../../src/blocks/slide/settings';

export function registerWeboraBlocks() {
	[
		container,
		heading,
		text,
		button,
		icon,
		image,
		gallery,
		loop,
		accordion,
		accordionItem,
		tabs,
		tab,
		slider,
		slide,
	].forEach( ( { metadata, settings } ) => {
		if ( ! getBlockType( metadata.name ) ) {
			registerBlockType( metadata, settings );
		}
	} );
}
