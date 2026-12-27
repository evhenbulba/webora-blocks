export const HEADING_LEVELS = [ 1, 2, 3, 4, 5, 6 ];
export const HEADING_TAGS = [ 'p', 'div', 'span' ];

export function resolveHeadingTag( level, tagName ) {
	if ( HEADING_TAGS.includes( tagName ) ) {
		return tagName;
	}
	return HEADING_LEVELS.includes( level ) ? `h${ level }` : 'h2';
}
