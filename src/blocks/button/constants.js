export const BUTTON_SIZES = [ 'small', 'medium', 'large' ];

export function resolveSize( size ) {
	return BUTTON_SIZES.includes( size ) ? size : 'medium';
}

export function buttonClassName( size ) {
	return `wp-element-button has-size-${ resolveSize( size ) }`;
}
