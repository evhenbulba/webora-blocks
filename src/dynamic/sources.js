/**
 * WordPress dependencies
 */
import { __ } from '@wordpress/i18n';

// Same names and types as Rendering\Dynamic::SOURCES.
export const SOURCES = {
	'post-title': {
		types: [ 'text' ],
		label: __( 'Post title', 'webora-blocks' ),
	},
	'post-excerpt': {
		types: [ 'text' ],
		label: __( 'Post excerpt', 'webora-blocks' ),
	},
	'post-date': {
		types: [ 'text' ],
		label: __( 'Post date', 'webora-blocks' ),
	},
	'author-name': {
		types: [ 'text' ],
		label: __( 'Author name', 'webora-blocks' ),
	},
	'post-terms': {
		types: [ 'text' ],
		label: __( 'Post terms', 'webora-blocks' ),
	},
	'comments-count': {
		types: [ 'text' ],
		label: __( 'Comments count', 'webora-blocks' ),
	},
	'post-meta': {
		types: [ 'text', 'url' ],
		label: __( 'Post meta', 'webora-blocks' ),
	},
	'post-permalink': {
		types: [ 'url' ],
		label: __( 'Post link', 'webora-blocks' ),
	},
	'author-archive': {
		types: [ 'url' ],
		label: __( 'Author archive', 'webora-blocks' ),
	},
	'featured-image': {
		types: [ 'image' ],
		label: __( 'Featured image', 'webora-blocks' ),
	},
};

// Fields of each block and their type, as Rendering\Dynamic::FIELDS.
export const FIELDS = {
	'webora/heading': { content: 'text' },
	'webora/text': { content: 'text' },
	'webora/button': { text: 'text', url: 'url' },
	'webora/image': { image: 'image', url: 'url' },
	'webora/container': { url: 'url' },
};

export const FIELD_LABELS = {
	content: __( 'Content source', 'webora-blocks' ),
	text: __( 'Text source', 'webora-blocks' ),
	url: __( 'Link source', 'webora-blocks' ),
	image: __( 'Image source', 'webora-blocks' ),
};

/**
 * Sources that can fill a field type.
 *
 * @param {string} type text, url or image.
 * @return {string[]} Source names.
 */
export function sourcesFor( type ) {
	return Object.keys( SOURCES ).filter( ( name ) =>
		SOURCES[ name ].types.includes( type )
	);
}
