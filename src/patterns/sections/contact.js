/**
 * Internal dependencies
 */
import {
	badge,
	button,
	buttons,
	card,
	grid,
	header,
	heading,
	r,
	section,
	text,
} from '../kit';

const channel = ( icon, title, description, action ) =>
	card( [
		badge( icon ),
		heading( title, { level: 3, size: 'h3' } ),
		text( description, { muted: true, values: { flexGrow: r( 1 ) } } ),
		buttons( [ action ] ),
	] );

export const contactColumns = () => [
	section( [
		header( {
			eyebrow: 'Contact',
			title: 'We would love to hear from you',
			lead: 'Questions, ideas or a project to discuss? Pick the way that suits you.',
		} ),
		grid( [
			channel(
				'mail',
				'Email',
				'Write to us any time. We reply within one business day.',
				button( 'hello@example.com', {
					outline: true,
					size: 'medium',
					raw: true,
					url: 'mailto:hello@example.com',
				} )
			),
			channel(
				'phone',
				'Phone',
				'Call us on weekdays from 9 am to 6 pm.',
				button( '+1 555 0100', {
					outline: true,
					size: 'medium',
					raw: true,
					url: 'tel:+15550100',
				} )
			),
			channel(
				'map-pin',
				'Office',
				'100 Main Street, Springfield',
				button( 'Get directions', { outline: true, size: 'medium' } )
			),
		] ),
	] ),
];
