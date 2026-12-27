/**
 * Internal dependencies
 */
import {
	avatar,
	card,
	grid,
	header,
	heading,
	image,
	r,
	section,
	stack,
	text,
} from '../kit';

const PEOPLE = [
	[ 'avatar-1.svg', 'Jordan Lee', 'Founder' ],
	[ 'avatar-2.svg', 'Sam Rivera', 'Lead designer' ],
	[ 'avatar-3.svg', 'Alex Morgan', 'Developer' ],
	[ 'avatar-4.svg', 'Taylor Brooks', 'Customer success' ],
];

export const teamGrid = () => [
	section( [
		header( {
			eyebrow: 'Team',
			title: 'Meet the people behind the work',
		} ),
		grid(
			PEOPLE.map( ( [ file, name, role ] ) =>
				stack(
					[
						image( file, {
							width: 240,
							height: 240,
							radius: '999px',
							ratio: '1/1',
						} ),
						heading( name, {
							level: 3,
							size: 'h4',
							values: {
								margin: r( { top: '8px', bottom: '0' } ),
							},
						} ),
						text( role, { size: 'small', muted: true } ),
					],
					{ gap: '4px', center: true }
				)
			),
			{
				columns: r(
					'repeat(4, 1fr)',
					'repeat(2, 1fr)',
					'repeat(2, 1fr)'
				),
				gap: '32px',
				mobileGap: '24px',
			}
		),
	] ),
];

export const teamBios = () => [
	section( [
		header( {
			eyebrow: 'About us',
			title: 'A small team with a lot of experience',
		} ),
		grid(
			PEOPLE.slice( 0, 3 ).map( ( [ file, name, role ] ) =>
				card(
					[
						avatar( file, '80px' ),
						stack(
							[
								heading( name, { level: 3, size: 'h4' } ),
								text( role, { size: 'small', muted: true } ),
							],
							{ gap: '4px' }
						),
						text(
							'Ten years of building websites for small businesses, shops and nonprofits.',
							{ muted: true }
						),
					],
					{ gap: '16px' }
				)
			)
		),
	] ),
];
