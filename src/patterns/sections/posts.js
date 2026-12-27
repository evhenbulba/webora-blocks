/**
 * Internal dependencies
 */
import {
	button,
	eyebrow,
	grid,
	header,
	heading,
	loop,
	postCard,
	postDate,
	postExcerpt,
	postImage,
	postTerms,
	postTitle,
	r,
	row,
	section,
	slider,
	stack,
} from '../kit';

export const postsGrid = ( { title = 'Latest articles', offset = 0 } = {} ) => [
	section( [
		row(
			[
				stack( [ eyebrow( 'Blog' ), heading( title ) ], {
					gap: '8px',
				} ),
				button( 'View all posts', { outline: true } ),
			],
			{ gap: '24px', justify: 'space-between', align: 'flex-end' }
		),
		loop(
			[
				postCard( [
					postImage(),
					postDate(),
					postTitle(),
					postExcerpt(),
				] ),
			],
			{
				perPage: 3,
				offset,
			}
		),
	] ),
];

export const postsCarousel = () => [
	section( [
		row(
			[
				stack( [ eyebrow( 'Blog' ), heading( 'Latest articles' ) ], {
					gap: '8px',
				} ),
				button( 'View all posts', { outline: true } ),
			],
			{ gap: '24px', justify: 'space-between', align: 'flex-end' }
		),
		slider( [], {
			label: 'Latest articles',
			arrows: 'sides',
			posts: loop(
				[
					postCard( [
						postImage(),
						postDate(),
						postTitle(),
						postExcerpt(),
					] ),
				],
				{ perPage: 9 }
			),
		} ),
	] ),
];

const LIST = {
	display: r( 'grid' ),
	gridTemplateColumns: r( '1fr' ),
	gap: r( { row: '24px', column: '24px' } ),
};

export const postsFeatured = () => [
	section( [
		header( { eyebrow: 'Blog', title: 'Featured stories', center: false } ),
		grid(
			[
				loop(
					[
						postCard( [
							postImage( { ratio: '4/3' } ),
							postTerms(),
							postTitle( 'h2' ),
							postExcerpt( 30 ),
						] ),
					],
					{ perPage: 1, values: LIST }
				),
				loop(
					[
						postCard(
							[
								postImage( { ratio: '1/1', radius: '8px' } ),
								stack( [ postDate(), postTitle( 'h4' ) ], {
									gap: '4px',
								} ),
							],
							{
								display: r( 'grid' ),
								gridTemplateColumns: r(
									'120px 1fr',
									undefined,
									'96px 1fr'
								),
								gap: r( { row: '16px', column: '16px' } ),
								alignItems: r( 'center' ),
							}
						),
					],
					{ perPage: 4, offset: 1, values: LIST }
				),
			],
			{ columns: r( '3fr 2fr', undefined, '1fr' ), gap: '48px' }
		),
	] ),
];
