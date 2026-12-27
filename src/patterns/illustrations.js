/**
 * Illustrations of the bundled patterns: simple shapes in soft colors. They are
 * generated so they stay small and consistent; `npm run build:patterns` writes
 * them to assets/patterns.
 */

const n = ( value ) => Math.round( value );

const svg = ( width, height, body ) =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ width } ${ height }" width="${ width }" height="${ height }">${ body }</svg>\n`;

const rect = ( x, y, width, height, radius, fill, extra = '' ) =>
	`<rect x="${ x }" y="${ y }" width="${ width }" height="${ height }" rx="${ radius }" fill="${ fill }"${ extra }/>`;

const GRAY = [ '#f1f5f9', '#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b' ];

// [ light, mid, strong ]
const TINTS = [
	[ '#e0e7ff', '#a5b4fc', '#6366f1' ],
	[ '#dcfce7', '#86efac', '#22c55e' ],
	[ '#fef3c7', '#fcd34d', '#f59e0b' ],
	[ '#ffe4e6', '#fda4af', '#f43f5e' ],
	[ '#e0f2fe', '#7dd3fc', '#0ea5e9' ],
	[ '#f3e8ff', '#d8b4fe', '#a855f7' ],
];

// App window: toolbar, sidebar, three cards and a chart.
function dashboard( [ light, mid, strong ] ) {
	const parts = [
		rect( 0, 0, 800, 600, 24, light ),
		rect( 48, 48, 704, 504, 16, '#ffffff' ),
		rect( 48, 48, 704, 48, 16, GRAY[ 0 ] ),
		...[ 76, 96, 116 ].map(
			( x ) => `<circle cx="${ x }" cy="72" r="6" fill="${ GRAY[ 2 ] }"/>`
		),
		rect( 72, 120, 160, 408, 12, GRAY[ 0 ] ),
	];
	for ( let i = 0; i < 5; i++ ) {
		parts.push(
			rect(
				92,
				148 + i * 36,
				i === 0 ? 120 : 96,
				12,
				6,
				i === 0 ? strong : GRAY[ 2 ]
			)
		);
	}
	for ( let i = 0; i < 3; i++ ) {
		const x = 256 + i * 164;
		parts.push(
			rect( x, 120, 148, 96, 12, i === 0 ? mid : GRAY[ 0 ] ),
			rect( x + 16, 144, 64, 10, 5, i === 0 ? strong : GRAY[ 2 ] ),
			rect( x + 16, 168, 96, 20, 6, i === 0 ? '#ffffff' : GRAY[ 1 ] )
		);
	}
	parts.push(
		rect( 256, 236, 476, 292, 12, GRAY[ 0 ] ),
		`<path d="M280 480L360 420L440 448L520 360L600 392L708 300V504H280Z" fill="${ mid }" fill-opacity="0.5"/>`,
		`<path d="M280 480L360 420L440 448L520 360L600 392L708 300" fill="none" stroke="${ strong }" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`
	);
	return svg( 800, 600, parts.join( '' ) );
}

// Color swatches and three sliders.
function swatches( [ light, mid, strong ] ) {
	const fills = [ strong, mid, light, GRAY[ 2 ], strong, GRAY[ 1 ] ];
	const parts = [
		rect( 0, 0, 800, 600, 24, light ),
		rect( 80, 64, 640, 472, 16, '#ffffff' ),
	];
	fills.forEach( ( fill, i ) =>
		parts.push(
			rect(
				120 + ( i % 3 ) * 192,
				104 + Math.floor( i / 3 ) * 128,
				176,
				104,
				12,
				fill,
				i === 4 ? ' fill-opacity="0.6"' : ''
			)
		)
	);
	[ 240, 360, 480 ].forEach( ( width, i ) => {
		const y = 388 + i * 44;
		parts.push(
			rect( 120, y, 560, 8, 4, GRAY[ 1 ] ),
			rect( 120, y, width, 8, 4, strong ),
			`<circle cx="${ 120 + width }" cy="${ y + 4 }" r="12" fill="#ffffff" stroke="${ strong }" stroke-width="4"/>`
		);
	} );
	return svg( 800, 600, parts.join( '' ) );
}

// List of three articles with thumbnails.
function articles( [ light, mid, strong ] ) {
	const parts = [ rect( 0, 0, 800, 600, 24, light ) ];
	for ( let i = 0; i < 3; i++ ) {
		const y = 88 + i * 148;
		parts.push(
			rect( 80, y, 640, 124, 16, '#ffffff' ),
			rect( 104, y + 20, 120, 84, 10, i === 0 ? strong : mid ),
			rect( 248, y + 28, 320 - i * 40, 14, 7, GRAY[ 3 ] ),
			rect( 248, y + 58, 360, 10, 5, GRAY[ 1 ] ),
			rect( 248, y + 80, 280, 10, 5, GRAY[ 1 ] )
		);
	}
	return svg( 800, 600, parts.join( '' ) );
}

// Sun over two layers of hills.
function landscape(
	width,
	height,
	[ sky, hill, deep ],
	sun = '#ffffff',
	mirror = false
) {
	const x = ( value ) => n( width * value );
	const y = ( value ) => n( height * value );
	const shapes = [
		`<circle cx="${ x( 0.72 ) }" cy="${ y( 0.3 ) }" r="${ y( 0.12 ) }" fill="${ sun }" fill-opacity="0.8"/>`,
		`<path d="M0 ${ y( 0.7 ) }L${ x( 0.25 ) } ${ y( 0.42 ) }L${ x( 0.5 ) } ${ y( 0.68 ) }L${ x( 0.7 ) } ${ y( 0.5 ) }L${ width } ${ y( 0.75 ) }V${ height }H0Z" fill="${ hill }"/>`,
		`<path d="M0 ${ y( 0.85 ) }Q${ x( 0.3 ) } ${ y( 0.7 ) } ${ x( 0.6 ) } ${ y( 0.84 ) }T${ width } ${ y( 0.82 ) }V${ height }H0Z" fill="${ deep }"/>`,
	].join( '' );
	return svg(
		width,
		height,
		`<rect width="${ width }" height="${ height }" fill="${ sky }"/>` +
			( mirror
				? `<g transform="matrix(-1 0 0 1 ${ width } 0)">${ shapes }</g>`
				: shapes )
	);
}

function avatar( [ light, mid, strong ] ) {
	return svg(
		240,
		240,
		`<rect width="240" height="240" fill="${ light }"/><circle cx="120" cy="96" r="44" fill="${ mid }"/><path d="M40 240c0-48 36-80 80-80s80 32 80 80z" fill="${ strong }" fill-opacity="0.6"/>`
	);
}

const MARKS = [
	'<circle cx="24" cy="24" r="16"/>',
	'<rect x="8" y="8" width="32" height="32" rx="8"/>',
	'<path d="M24 6L42 40H6z"/>',
	'<path d="M24 4L44 24L24 44L4 24z"/>',
	'<path d="M24 6a18 18 0 1 0 0 36a18 18 0 1 0 0-36zm0 9a9 9 0 1 1 0 18a9 9 0 1 1 0-18z" fill-rule="evenodd"/>',
	'<circle cx="18" cy="24" r="12"/><circle cx="30" cy="24" r="12" fill-opacity="0.6"/>',
];

// Abstract mark and a "wordmark" of two bars; no real brands.
function logo( index ) {
	return svg(
		160,
		48,
		`<g fill="${ GRAY[ 4 ] }">${ MARKS[ index ] }${ rect( 56, 14, 64 + ( index % 3 ) * 14, 10, 5, GRAY[ 4 ] ) }${ rect( 56, 28, 40 + ( index % 2 ) * 20, 6, 3, GRAY[ 4 ], ' fill-opacity="0.6"' ) }</g>`
	);
}

export const ILLUSTRATIONS = {
	'hero.svg': dashboard( TINTS[ 0 ] ),
	'hero-background.svg': landscape(
		1600,
		900,
		[ '#334155', '#1e293b', '#0f172a' ],
		GRAY[ 3 ]
	),
	'feature-1.svg': dashboard( TINTS[ 4 ] ),
	'feature-2.svg': swatches( TINTS[ 1 ] ),
	'feature-3.svg': articles( TINTS[ 2 ] ),
	...Object.fromEntries(
		[ 0, 1, 2, 3 ].map( ( i ) => [
			`avatar-${ i + 1 }.svg`,
			avatar( TINTS[ i ] ),
		] )
	),
	...Object.fromEntries(
		MARKS.map( ( mark, i ) => [ `logo-${ i + 1 }.svg`, logo( i ) ] )
	),
	...Object.fromEntries(
		TINTS.map( ( tint, i ) => [
			`gallery-${ i + 1 }.svg`,
			landscape( 800, 600, tint, '#ffffff', i % 2 === 1 ),
		] )
	),
};
