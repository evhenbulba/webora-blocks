/**
 * Internal dependencies
 */
import {
	FONT,
	avatar,
	card,
	grid,
	header,
	icon,
	r,
	row,
	section,
	slider,
	stack,
	text,
} from '../kit';

const person = ( file, name, role, size = '48px' ) =>
	row(
		[
			avatar( file, size ),
			stack(
				[
					text( name, {
						raw: true,
						values: { fontWeight: r( '600' ) },
					} ),
					text( role, { size: 'small', muted: true } ),
				],
				{ gap: '2px' }
			),
		],
		{ align: 'center', values: { flexWrap: r( 'nowrap' ) } }
	);

const review = ( quote, file, name, role, values ) =>
	card(
		[
			icon( 'quote', '28px', { opacity: r( 0.4 ) } ),
			text( quote, { values: { flexGrow: r( 1 ) } } ),
			person( file, name, role ),
		],
		{ gap: '20px', values }
	);

export const testimonialsCards = () => [
	section( [
		header( {
			eyebrow: 'Testimonials',
			title: 'Loved by people who build websites',
		} ),
		grid( [
			review(
				'We rebuilt our home page in two days. It looks great on every phone we tested.',
				'avatar-1.svg',
				'Jordan Lee',
				'Marketing lead'
			),
			review(
				'Presets keep our pages consistent, even when five people edit them.',
				'avatar-2.svg',
				'Sam Rivera',
				'Founder'
			),
			review(
				'Finally a builder that does not fight my theme. Clean, fast and simple.',
				'avatar-3.svg',
				'Alex Morgan',
				'Product designer'
			),
		] ),
	] ),
];

export const testimonialQuote = () => [
	section( [
		stack(
			[
				icon( 'quote', '40px', { opacity: r( 0.4 ) } ),
				text(
					'Our new site went live in a week, and the team updates it without asking developers for help.',
					{
						values: {
							fontSize: FONT.quote,
							fontWeight: r( '500' ),
							lineHeight: r( 1.4 ),
						},
					}
				),
				row(
					[
						person(
							'avatar-4.svg',
							'Taylor Brooks',
							'Head of content',
							'64px'
						),
					],
					{
						justify: 'center',
					}
				),
			],
			{
				gap: '24px',
				center: true,
				values: {
					maxWidth: r( '860px' ),
					margin: r( { left: 'auto', right: 'auto' } ),
				},
			}
		),
	] ),
];

// Cards grow to the height of the tallest slide.
const FILL = { flexGrow: r( 1 ) };

export const testimonialsCarousel = () => [
	section( [
		header( {
			eyebrow: 'Testimonials',
			title: 'What our customers say',
		} ),
		slider(
			[
				[
					'We rebuilt our home page in two days. It looks great on every phone we tested.',
					'avatar-1.svg',
					'Jordan Lee',
					'Marketing lead',
				],
				[
					'Presets keep our pages consistent, even when five people edit them.',
					'avatar-2.svg',
					'Sam Rivera',
					'Founder',
				],
				[
					'Finally a builder that does not fight my theme. Clean, fast and simple.',
					'avatar-3.svg',
					'Alex Morgan',
					'Product designer',
				],
				[
					'Our new site went live in a week, and the team updates it on their own.',
					'avatar-4.svg',
					'Taylor Brooks',
					'Head of content',
				],
				[
					'The sections look good out of the box and are easy to make our own.',
					'avatar-1.svg',
					'Casey Kim',
					'Agency owner',
				],
			].map( ( item ) => [ review( ...item, FILL ) ] ),
			{ label: 'Customer reviews' }
		),
	] ),
];
