/**
 * Building blocks of the bundled patterns.
 *
 * A pattern is a list of block tuples [ name, attributes, innerBlocks ]. Translated
 * text and illustration URLs are markers that src/patterns/php.js turns into PHP
 * calls, so the generated files stay translatable and point to the installed plugin.
 * Patterns set no colors of their own: only neutral translucent fills and borders.
 */

/**
 * Internal dependencies
 */
import { DEFAULT_QUERY } from '../blocks/loop/query';

export const t = ( value ) => `[[t:${ value }]]`;
export const ta = ( value ) => `[[a:${ value }]]`;
// Translated text of a block attribute stored in the block comment, such as a tab title.
export const tj = ( value ) => `[[j:${ value }]]`;
export const asset = ( file ) => `[[asset:${ file }]]`;

export const CARD_BACKGROUND = 'rgba(0, 0, 0, 0.04)';
export const CARD_BORDER = 'rgba(0, 0, 0, 0.12)';
export const OVERLAY = 'rgba(0, 0, 0, 0.5)';

/**
 * Value per device; devices without a value inherit (desktop-first).
 *
 * @param {*} desktop Desktop value.
 * @param {*} tablet  Tablet value.
 * @param {*} mobile  Mobile value.
 * @return {Object} Responsive value.
 */
export function r( desktop, tablet, mobile ) {
	return Object.fromEntries(
		Object.entries( { desktop, tablet, mobile } ).filter(
			( [ , value ] ) => value !== undefined
		)
	);
}

export const sides = ( value ) => ( {
	top: value,
	right: value,
	bottom: value,
	left: value,
} );

export const corners = ( value ) => ( {
	topLeft: value,
	topRight: value,
	bottomRight: value,
	bottomLeft: value,
} );

const style = ( values ) => ( {
	version: 1,
	values: Object.fromEntries(
		Object.entries( values ).filter(
			( [ , value ] ) => value !== undefined
		)
	),
} );

const gap = ( desktop, mobile ) =>
	r(
		{ row: desktop, column: desktop },
		undefined,
		mobile && { row: mobile, column: mobile }
	);

const NO_MARGIN = r( { top: '0', bottom: '0' } );

const SPACE = {
	large: r(
		{ top: '128px', bottom: '128px' },
		{ top: '96px', bottom: '96px' },
		{ top: '72px', bottom: '72px' }
	),
	normal: r(
		{ top: '96px', bottom: '96px' },
		{ top: '80px', bottom: '80px' },
		{ top: '64px', bottom: '64px' }
	),
	compact: r( { top: '64px', bottom: '64px' }, undefined, {
		top: '48px',
		bottom: '48px',
	} ),
};

export const FONT = {
	display: r( '56px', '48px', '36px' ),
	h2: r( '40px', '34px', '28px' ),
	h3: r( '22px', undefined, '20px' ),
	h4: r( '18px' ),
	lead: r( '20px', undefined, '18px' ),
	quote: r( '28px', '24px', '20px' ),
	stat: r( '48px', '40px', '36px' ),
	small: r( '14px' ),
};

/**
 * Full-width section with a centered column of content.
 *
 * @param {Array}  content        Blocks of the column.
 * @param {Object} options        Options.
 * @param {string} options.space  Vertical padding: large, normal or compact.
 * @param {Object} options.values Extra style values of the section.
 * @param {Object} options.inner  Extra style values of the column.
 * @return {Array} Block tuple.
 */
export function section(
	content,
	{ space = 'normal', values = {}, inner = {} } = {}
) {
	return [
		'webora/container',
		{
			tagName: 'section',
			align: 'full',
			wbStyle: style( {
				padding: SPACE[ space ],
				margin: NO_MARGIN,
				...values,
			} ),
		},
		[
			[
				'webora/container',
				{
					wbStyle: style( {
						display: r( 'flex' ),
						flexDirection: r( 'column' ),
						gap: gap( '48px', '32px' ),
						maxWidth: r( '1200px' ),
						margin: r( { left: 'auto', right: 'auto' } ),
						padding: r(
							{ left: '24px', right: '24px' },
							undefined,
							{ left: '16px', right: '16px' }
						),
						...inner,
					} ),
				},
				content,
			],
		],
	];
}

export function stack(
	content,
	{ gap: size = '16px', center = false, values = {} } = {}
) {
	return [
		'webora/container',
		{
			wbStyle: style( {
				display: r( 'flex' ),
				flexDirection: r( 'column' ),
				gap: gap( size ),
				alignItems: center ? r( 'center' ) : undefined,
				textAlign: center ? r( 'center' ) : undefined,
				...values,
			} ),
		},
		content,
	];
}

export function row(
	content,
	{ gap: size = '12px', justify, align, values = {} } = {}
) {
	return [
		'webora/container',
		{
			wbStyle: style( {
				display: r( 'flex' ),
				flexWrap: r( 'wrap' ),
				gap: gap( size ),
				justifyContent:
					typeof justify === 'string' ? r( justify ) : justify,
				alignItems: align && r( align ),
				...values,
			} ),
		},
		content,
	];
}

export function grid(
	content,
	{
		columns = r( 'repeat(3, 1fr)', 'repeat(2, 1fr)', '1fr' ),
		gap: size = '24px',
		mobileGap,
		values = {},
	} = {}
) {
	return [
		'webora/container',
		{
			wbStyle: style( {
				display: r( 'grid' ),
				gridTemplateColumns: columns,
				gap: gap( size, mobileGap ),
				...values,
			} ),
		},
		content,
	];
}

export function heading(
	content,
	{ level = 2, size = 'h2', values = {} } = {}
) {
	return [
		'webora/heading',
		{
			content: t( content ),
			level,
			wbStyle: style( {
				fontSize: FONT[ size ],
				fontWeight: r( '700' ),
				lineHeight: r(
					size === 'display' || size === 'h2' ? 1.15 : 1.3
				),
				margin: NO_MARGIN,
				...values,
			} ),
		},
	];
}

export function text(
	content,
	{ size, muted = false, raw = false, values = {} } = {}
) {
	return [
		'webora/text',
		{
			content: raw ? content : t( content ),
			wbStyle: style( {
				fontSize: size && FONT[ size ],
				opacity: muted ? r( 0.8 ) : undefined,
				margin: NO_MARGIN,
				...values,
			} ),
		},
	];
}

export function eyebrow( content ) {
	return text( content, {
		size: 'small',
		values: {
			fontWeight: r( '600' ),
			textTransform: r( 'uppercase' ),
			letterSpacing: r( '0.08em' ),
		},
	} );
}

/**
 * Eyebrow, title and lead of a section, centered by default.
 *
 * @param {Object}  options         Options.
 * @param {string}  options.eyebrow Small label above the title.
 * @param {string}  options.title   Title.
 * @param {string}  options.lead    Text under the title.
 * @param {number}  options.level   Heading level.
 * @param {string}  options.size    Title size, a key of FONT.
 * @param {boolean} options.center  Center the header.
 * @return {Array} Block tuple.
 */
export function header( {
	eyebrow: label,
	title,
	lead,
	level = 2,
	size = 'h2',
	center = true,
} ) {
	return stack(
		[
			label && eyebrow( label ),
			heading( title, { level, size } ),
			lead && text( lead, { size: 'lead', muted: true } ),
		],
		{
			center,
			values: center
				? {
						maxWidth: r( '720px' ),
						margin: r( { left: 'auto', right: 'auto' } ),
					}
				: {},
		}
	);
}

export function button(
	label,
	{
		outline = false,
		icon: name,
		url = '#',
		raw = false,
		size = 'large',
		values,
	} = {}
) {
	return [
		'webora/button',
		{
			text: raw ? label : t( label ),
			url,
			size,
			...( outline ? { className: 'is-style-outline' } : {} ),
			...( name ? { icon: name } : {} ),
			...( values ? { wbStyle: style( values ) } : {} ),
		},
	];
}

// On phones the buttons stack and take the full width, so they line up.
export function buttons( list, { center = false, justify } = {} ) {
	return row( list, {
		justify: justify || ( center ? 'center' : undefined ),
		values: { flexDirection: r( undefined, undefined, 'column' ) },
	} );
}

export function icon( name, size = '28px', values = {} ) {
	return [
		'webora/icon',
		{ icon: name, wbStyle: style( { fontSize: r( size ), ...values } ) },
	];
}

/**
 * Icon on a rounded translucent tile.
 *
 * @param {string} name Lucide icon.
 * @return {Array} Block tuple.
 */
export function badge( name ) {
	return [
		'webora/container',
		{
			wbStyle: style( {
				display: r( 'flex' ),
				justifyContent: r( 'center' ),
				alignItems: r( 'center' ),
				width: r( '56px' ),
				height: r( '56px' ),
				flexShrink: r( 0 ),
				backgroundColor: r( CARD_BACKGROUND ),
				borderRadius: r( corners( '12px' ) ),
			} ),
		},
		[ icon( name ) ],
	];
}

export function card(
	content,
	{ gap: size = '16px', center = false, highlight = false, values = {} } = {}
) {
	return stack( content, {
		gap: size,
		center,
		values: {
			padding: r( sides( '32px' ), undefined, sides( '24px' ) ),
			border: r(
				sides( {
					width: highlight ? '2px' : '1px',
					style: 'solid',
					color: highlight ? 'currentColor' : CARD_BORDER,
				} )
			),
			borderRadius: r( corners( '16px' ) ),
			...values,
		},
	} );
}

export function image(
	file,
	{ alt = '', width, height, radius = '16px', ratio, values = {} } = {}
) {
	return [
		'webora/image',
		{
			url: asset( file ),
			alt: alt ? ta( alt ) : '',
			width,
			height,
			wbStyle: style( {
				borderRadius: radius ? r( corners( radius ) ) : undefined,
				// Themes give figure a bottom margin that beats the block's :where() reset.
				margin: NO_MARGIN,
				aspectRatio: ratio && r( ratio ),
				objectFit: ratio && r( 'cover' ),
				...values,
			} ),
		},
	];
}

// Avatars stand next to the person's name, so they are decorative.
export function avatar( file, size ) {
	return image( file, {
		width: 240,
		height: 240,
		radius: '999px',
		values: { width: r( size ), flexShrink: r( 0 ) },
	} );
}

export function check( item ) {
	return row(
		[
			icon( 'check', '20px', {
				flexShrink: r( 0 ),
				margin: r( { top: '3px' } ),
			} ),
			text( item ),
		],
		{ align: 'flex-start', values: { flexWrap: r( 'nowrap' ) } }
	);
}

export function stat( value, label ) {
	return stack(
		[
			text( value, {
				values: {
					fontSize: FONT.stat,
					fontWeight: r( '700' ),
					lineHeight: r( 1.1 ),
				},
			} ),
			text( label, { muted: true } ),
		],
		{ gap: '4px', center: true }
	);
}

/**
 * Accordion of questions and answers; the first item starts open. Headers
 * are styled through the accordion's `header` part.
 *
 * @param {Array[]} items          [ question, answer ] pairs.
 * @param {Object}  options        Options.
 * @param {boolean} options.faq    Add FAQPage structured data.
 * @param {Object}  options.values Extra style values of the accordion.
 * @return {Array} Block tuple.
 */
export function accordion( items, { faq = true, values = {} } = {} ) {
	return [
		'webora/accordion',
		{
			faq,
			wbStyle: {
				...style( {
					display: r( 'flex' ),
					flexDirection: r( 'column' ),
					...values,
				} ),
				parts: {
					header: {
						values: {
							fontSize: FONT.h4,
							fontWeight: r( '600' ),
							padding: r( { top: '20px', bottom: '20px' } ),
						},
					},
					content: {
						values: { padding: r( { bottom: '20px' } ) },
					},
				},
			},
		},
		items.map( ( [ question, answer ], index ) => [
			'webora/accordion-item',
			{ title: t( question ), open: index === 0 },
			[ text( answer, { muted: true } ) ],
		] ),
	];
}

/**
 * Tabs with a title and blocks per tab. A centered tab list starts at the
 * left on phones, where it scrolls.
 *
 * @param {Array[]} list           [ title, blocks ] pairs.
 * @param {Object}  options        Options.
 * @param {boolean} options.center Center the tab list.
 * @return {Array} Block tuple.
 */
export function tabs( list, { center = false } = {} ) {
	return [
		'webora/tabs',
		{
			wbStyle: {
				version: 1,
				parts: {
					list: {
						values: {
							display: r( 'flex' ),
							gap: r( { row: '0px', column: '4px' } ),
							...( center
								? {
										justifyContent: r(
											'center',
											undefined,
											'flex-start'
										),
									}
								: {} ),
						},
					},
					tab: {
						values: {
							fontWeight: r( '600' ),
							padding: r(
								{
									top: '12px',
									right: '20px',
									bottom: '12px',
									left: '20px',
								},
								undefined,
								{
									top: '10px',
									right: '14px',
									bottom: '10px',
									left: '14px',
								}
							),
						},
					},
					panel: {
						values: {
							padding: r( { top: '40px' }, undefined, {
								top: '28px',
							} ),
						},
					},
				},
			},
		},
		list.map( ( [ title, content ] ) => [
			'webora/tab',
			{ title: tj( title ) },
			content,
		] ),
	];
}

/**
 * Slider with one list of blocks per slide, or with the posts of a loop.
 *
 * @param {Array[]} slides           Blocks of each slide.
 * @param {Object}  options          Options.
 * @param {Array}   options.posts    Loop Builder whose posts are the slides
 *                                   (slides are ignored).
 * @param {string}  options.label    Accessible name of the carousel.
 * @param {Object}  options.perView  Slides per view per device.
 * @param {Object}  options.gap      Slide gap per device.
 * @param {string}  options.arrows   sides, below or none.
 * @param {boolean} options.dots     Show dots.
 * @param {number}  options.autoplay Interval in milliseconds; 0 turns autoplay off.
 * @return {Array} Block tuple.
 */
export function slider(
	slides,
	{
		label,
		perView = r( 3, 2, 1 ),
		gap: slideGap = r( '24px', undefined, '16px' ),
		arrows = 'below',
		dots = true,
		autoplay = 0,
		posts,
	} = {}
) {
	return [
		'webora/slider',
		{
			label: tj( label ),
			arrows,
			dots,
			...( autoplay ? { autoplay: true, interval: autoplay } : {} ),
			wbStyle: style( { slidesPerView: perView, slideGap } ),
		},
		posts
			? [ posts ]
			: slides.map( ( content ) => [ 'webora/slide', {}, content ] ),
	];
}

/**
 * Loop Builder with a card template.
 *
 * @param {Array}  template        Template blocks.
 * @param {Object} options         Options.
 * @param {number} options.perPage Posts shown.
 * @param {number} options.offset  Posts skipped.
 * @param {Object} options.values  Layout; default is the block's 3 / 2 / 1 grid.
 * @return {Array} Block tuple.
 */
export function loop( template, { perPage = 3, offset = 0, values } = {} ) {
	return [
		'webora/loop',
		{
			query: { ...DEFAULT_QUERY, perPage, offset },
			...( values ? { wbStyle: style( values ) } : {} ),
		},
		template,
	];
}

export function postCard( content, values = {} ) {
	return [
		'webora/container',
		{
			wbDynamic: { url: { source: 'post-permalink' } },
			wbStyle: style( {
				display: r( 'flex' ),
				flexDirection: r( 'column' ),
				gap: gap( '12px' ),
				...values,
			} ),
		},
		content,
	];
}

export function postImage( { ratio = '16/9', radius = '12px' } = {} ) {
	return [
		'webora/image',
		{
			wbDynamic: { image: { source: 'featured-image' } },
			wbStyle: style( {
				borderRadius: r( corners( radius ) ),
				margin: NO_MARGIN,
				aspectRatio: r( ratio ),
				objectFit: r( 'cover' ),
			} ),
		},
	];
}

export function postTitle( size = 'h3' ) {
	return [
		'webora/heading',
		{
			level: 3,
			wbDynamic: { content: { source: 'post-title' } },
			wbStyle: style( {
				fontSize: FONT[ size ],
				fontWeight: r( '700' ),
				lineHeight: r( 1.3 ),
				margin: NO_MARGIN,
			} ),
		},
	];
}

const postText = ( source, values ) => [
	'webora/text',
	{
		wbDynamic: { content: source },
		wbStyle: style( { margin: NO_MARGIN, ...values } ),
	},
];

export const postDate = () =>
	postText(
		{ source: 'post-date' },
		{ fontSize: FONT.small, opacity: r( 0.8 ) }
	);

export const postExcerpt = ( length = 20 ) =>
	postText( { source: 'post-excerpt', length }, { opacity: r( 0.8 ) } );

export const postTerms = () =>
	postText(
		{ source: 'post-terms', taxonomy: 'category' },
		{
			fontSize: FONT.small,
			fontWeight: r( '600' ),
			textTransform: r( 'uppercase' ),
			letterSpacing: r( '0.08em' ),
		}
	);
