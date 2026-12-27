/**
 * Internal dependencies
 */
import { useIcons } from './load-icons';

// Mirrors Icons::ALLOWED_TAGS / ALLOWED_ATTRIBUTES / ALLOWED_FILLS in PHP.
const TAGS = [
	'path',
	'circle',
	'line',
	'polyline',
	'polygon',
	'rect',
	'ellipse',
];
const ATTRIBUTES = [
	'd',
	'cx',
	'cy',
	'r',
	'rx',
	'ry',
	'x',
	'y',
	'x1',
	'y1',
	'x2',
	'y2',
	'width',
	'height',
	'points',
	'fill',
];
const FILLS = [ 'currentColor', 'none' ];

// Mirrors SvgSanitizer::TAGS, ATTRIBUTES, ENUMS and value() in PHP: custom
// icons are checked again when they are shown.
export const CUSTOM_TAGS = [ ...TAGS, 'g' ];
export const CUSTOM_ATTRIBUTES = [
	'd',
	'points',
	'cx',
	'cy',
	'r',
	'rx',
	'ry',
	'x',
	'y',
	'x1',
	'y1',
	'x2',
	'y2',
	'width',
	'height',
	'fill',
	'stroke',
	'fill-rule',
	'clip-rule',
	'stroke-width',
	'stroke-linecap',
	'stroke-linejoin',
	'transform',
	'opacity',
	'fill-opacity',
	'stroke-opacity',
];
const ENUMS = {
	'fill-rule': [ 'nonzero', 'evenodd' ],
	'clip-rule': [ 'nonzero', 'evenodd' ],
	'stroke-linecap': [ 'butt', 'round', 'square' ],
	'stroke-linejoin': [ 'miter', 'round', 'bevel', 'miter-clip', 'arcs' ],
};
const NUMBER = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
const MAX_DEPTH = 8;

const inRange = ( value, min, max ) =>
	NUMBER.test( value ) && Number( value ) >= min && Number( value ) <= max
		? value
		: null;

/**
 * A checked attribute value of a custom icon, or null.
 *
 * @param {string} attribute Attribute name.
 * @param {*}      raw       Value.
 * @return {string|null} Value to render.
 */
export function customValue( attribute, raw ) {
	if (
		! CUSTOM_ATTRIBUTES.includes( attribute ) ||
		( typeof raw !== 'string' && typeof raw !== 'number' )
	) {
		return null;
	}
	const value = String( raw ).trim();
	if ( value === '' ) {
		return null;
	}
	switch ( attribute ) {
		case 'd':
			return /^[MmZzLlHhVvCcSsQqTtAaEe0-9\s,.+-]+$/.test( value )
				? value
				: null;
		case 'points':
			return /^[0-9eE\s,.+-]+$/.test( value ) ? value : null;
		case 'fill':
		case 'stroke':
			return value === 'none' ? 'none' : 'currentColor';
		case 'transform':
			return /^(?:\s*(?:matrix|translate|scale|rotate|skewX|skewY)\s*\([0-9eE\s,.+-]*\)\s*,?)+\s*$/.test(
				value
			)
				? value
				: null;
		case 'stroke-width':
			return inRange( value, 0, 100 );
		case 'opacity':
		case 'fill-opacity':
		case 'stroke-opacity':
			return inRange( value, 0, 1 );
	}
	if ( ENUMS[ attribute ] ) {
		return ENUMS[ attribute ].includes( value ) ? value : null;
	}
	const number = value.replace( /px$/, '' );
	return NUMBER.test( number ) ? number : null;
}

// React props of SVG attributes: stroke-width → strokeWidth.
const camel = ( name ) =>
	name.replace( /-([a-z])/g, ( _, letter ) => letter.toUpperCase() );

function customAttributes( attributes ) {
	return Object.fromEntries(
		Object.entries( attributes ?? {} )
			.map( ( [ name, value ] ) => [ name, customValue( name, value ) ] )
			.filter( ( [ , value ] ) => value !== null )
			.map( ( [ name, value ] ) => [ camel( name ), value ] )
	);
}

function CustomNodes( { nodes, depth } ) {
	return ( nodes ?? [] )
		.filter(
			( node ) =>
				Array.isArray( node ) &&
				CUSTOM_TAGS.includes( node[ 0 ] ) &&
				( node[ 0 ] !== 'g' || depth < MAX_DEPTH )
		)
		.map( ( [ Tag, attributes, children ], index ) =>
			Tag === 'g' ? (
				<g key={ index } { ...customAttributes( attributes ) }>
					<CustomNodes nodes={ children } depth={ depth + 1 } />
				</g>
			) : (
				<Tag key={ index } { ...customAttributes( attributes ) } />
			)
		);
}

function allowedAttributes( attributes ) {
	return Object.fromEntries(
		Object.entries( attributes ?? {} ).filter(
			( [ name, value ] ) =>
				ATTRIBUTES.includes( name ) &&
				( typeof value === 'string' || typeof value === 'number' ) &&
				( name !== 'fill' || FILLS.includes( value ) )
		)
	);
}

const a11y = ( label ) =>
	label
		? { role: 'img', 'aria-label': label }
		: { 'aria-hidden': 'true', focusable: 'false' };

/**
 * A custom icon: its own viewBox, filled or stroked with the text color.
 *
 * @param {Object} props       Props.
 * @param {Object} props.icon  Icon { viewBox, mode, stroke?, nodes }.
 * @param {string} props.label Accessible name; empty makes it decorative.
 */
export function CustomIconSvg( { icon, label } ) {
	const box = String( icon.viewBox ?? '' ).split( ' ' );
	if ( box.length !== 4 || ! box.every( ( part ) => NUMBER.test( part ) ) ) {
		return null;
	}
	const paint =
		icon.mode === 'stroke'
			? {
					fill: 'none',
					stroke: 'currentColor',
					...customAttributes( {
						'stroke-width': icon.stroke?.width,
						'stroke-linecap': icon.stroke?.linecap,
						'stroke-linejoin': icon.stroke?.linejoin,
					} ),
				}
			: { fill: 'currentColor' };
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox={ box.join( ' ' ) }
			width="1em"
			height="1em"
			{ ...paint }
			className="wb-icon wb-icon--custom"
			{ ...a11y( label ) }
		>
			<CustomNodes nodes={ icon.nodes } depth={ 1 } />
		</svg>
	);
}

export function IconSvg( { nodes, label, icon } ) {
	if ( icon?.custom ) {
		return <CustomIconSvg icon={ icon } label={ label } />;
	}
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			width="1em"
			height="1em"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			className="wb-icon"
			{ ...a11y( label ) }
		>
			{ ( nodes ?? icon?.nodes ?? [] )
				.filter(
					( node ) =>
						Array.isArray( node ) && TAGS.includes( node[ 0 ] )
				)
				.map( ( [ Tag, attributes ], index ) => (
					<Tag key={ index } { ...allowedAttributes( attributes ) } />
				) ) }
		</svg>
	);
}

export function IconPreview( { name, label } ) {
	const icons = useIcons();
	const icon = icons?.[ name ];
	if ( ! icon?.nodes ) {
		return <span className="wb-icon-placeholder" aria-hidden="true" />;
	}
	return <IconSvg icon={ icon } label={ label } />;
}
