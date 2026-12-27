/**
 * WordPress dependencies
 */
import { getCategories, setCategories } from '@wordpress/blocks';

// WordPress gets this category from BlockRegistry::add_category() in PHP.
setCategories( [
	{ slug: 'webora-blocks', title: 'Webora Blocks' },
	...getCategories(),
] );
