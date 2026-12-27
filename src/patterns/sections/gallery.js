/**
 * Internal dependencies
 */
import { header, image, section } from '../kit';

export const galleryGrid = () => [
	section( [
		header( {
			eyebrow: 'Gallery',
			title: 'Selected work',
			lead: 'A few highlights from our recent projects.',
		} ),
		[
			'webora/gallery',
			{ lightbox: true },
			[ 1, 2, 3, 4, 5, 6 ].map( ( i ) =>
				image( `gallery-${ i }.svg`, {
					alt: 'Abstract landscape illustration',
					width: 800,
					height: 600,
					radius: '12px',
					ratio: '4/3',
				} )
			),
		],
	] ),
];
