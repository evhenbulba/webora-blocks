/**
 * WordPress dependencies
 */
import { registerBlockType } from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import container from '../blocks/container/settings';
import heading from '../blocks/heading/settings';
import text from '../blocks/text/settings';
import button from '../blocks/button/settings';
import icon from '../blocks/icon/settings';
import image from '../blocks/image/settings';
import gallery from '../blocks/gallery/settings';
import loop from '../blocks/loop/settings';
import spacer from '../blocks/spacer/settings';
import divider from '../blocks/divider/settings';
import accordion from '../blocks/accordion/settings';
import accordionItem from '../blocks/accordion-item/settings';
import tabs from '../blocks/tabs/settings';
import tab from '../blocks/tab/settings';
import slider from '../blocks/slider/settings';
import slide from '../blocks/slide/settings';
import '../controls/controls.scss';
import '../presets/store';
import '../dynamic';

[
	container,
	heading,
	text,
	button,
	icon,
	image,
	gallery,
	loop,
	spacer,
	divider,
	accordion,
	accordionItem,
	tabs,
	tab,
	slider,
	slide,
].forEach( ( { metadata, settings } ) =>
	registerBlockType( metadata, settings )
);
