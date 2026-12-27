/**
 * WordPress dependencies
 */
import { __ } from '@wordpress/i18n';

const gap = ( size ) => ( { desktop: { row: size, column: size } } );

/**
 * Starting layouts of an empty container. `boxes` are the [ x, y, width, height ]
 * rectangles of the button icon.
 */
export const LAYOUTS = [
	{
		name: 'block',
		title: __( 'Block', 'webora-blocks' ),
		boxes: [ [ 4, 8, 40, 32 ] ],
		values: { display: { desktop: 'block' } },
	},
	{
		name: 'row',
		title: __( 'Row', 'webora-blocks' ),
		boxes: [
			[ 4, 16, 10, 16 ],
			[ 17, 16, 16, 16 ],
			[ 36, 16, 8, 16 ],
		],
		values: {
			display: { desktop: 'flex' },
			flexDirection: { desktop: 'row' },
			flexWrap: { desktop: 'wrap' },
			gap: gap( '16px' ),
		},
	},
	{
		name: 'column',
		title: __( 'Column', 'webora-blocks' ),
		boxes: [
			[ 4, 8, 40, 9 ],
			[ 4, 20, 40, 9 ],
			[ 4, 32, 40, 8 ],
		],
		values: {
			display: { desktop: 'flex' },
			flexDirection: { desktop: 'column' },
			gap: gap( '16px' ),
		},
	},
	{
		name: 'grid-2',
		title: __( '2 columns', 'webora-blocks' ),
		boxes: [
			[ 4, 8, 18, 32 ],
			[ 26, 8, 18, 32 ],
		],
		values: {
			display: { desktop: 'grid' },
			gridTemplateColumns: { desktop: 'repeat(2, 1fr)', mobile: '1fr' },
			gap: gap( '24px' ),
		},
	},
	{
		name: 'grid-3',
		title: __( '3 columns', 'webora-blocks' ),
		boxes: [
			[ 4, 8, 11, 32 ],
			[ 18, 8, 12, 32 ],
			[ 33, 8, 11, 32 ],
		],
		values: {
			display: { desktop: 'grid' },
			gridTemplateColumns: {
				desktop: 'repeat(3, 1fr)',
				tablet: 'repeat(2, 1fr)',
				mobile: '1fr',
			},
			gap: gap( '24px' ),
		},
	},
];
