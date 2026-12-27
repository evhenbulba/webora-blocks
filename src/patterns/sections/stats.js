/**
 * Internal dependencies
 */
import {
	button,
	buttons,
	card,
	eyebrow,
	grid,
	header,
	heading,
	r,
	section,
	stack,
	stat,
	text,
} from '../kit';

const NUMBERS = [
	[ '10k+', 'Websites launched' ],
	[ '99.9%', 'Uptime' ],
	[ '4.9/5', 'Average rating' ],
	[ '24/7', 'Support' ],
];

export const statsRow = () => [
	section(
		[
			header( { title: 'Numbers that speak for themselves' } ),
			grid(
				NUMBERS.map( ( [ value, label ] ) => stat( value, label ) ),
				{
					columns: r( 'repeat(4, 1fr)', undefined, 'repeat(2, 1fr)' ),
					gap: '32px',
				}
			),
		],
		{ space: 'compact' }
	),
];

export const statsSplit = () => [
	section( [
		grid(
			[
				stack(
					[
						eyebrow( 'Results' ),
						heading( 'Built for growth' ),
						text(
							'Teams of every size use our tools to publish faster and keep their sites consistent.',
							{
								size: 'lead',
								muted: true,
							}
						),
						buttons( [
							button( 'Read customer stories', {
								outline: true,
							} ),
						] ),
					],
					{ gap: '20px' }
				),
				grid(
					NUMBERS.map( ( [ value, label ] ) =>
						card( [ stat( value, label ) ], { center: true } )
					),
					{ columns: r( 'repeat(2, 1fr)' ), gap: '16px' }
				),
			],
			{
				columns: r( 'repeat(2, 1fr)', undefined, '1fr' ),
				gap: '64px',
				mobileGap: '32px',
				values: { alignItems: r( 'center' ) },
			}
		),
	] ),
];
