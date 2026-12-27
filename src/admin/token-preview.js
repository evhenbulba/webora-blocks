/**
 * Internal dependencies
 */
import { shadow as shadowCss } from '../style-engine/validators';

export function TokenPreview( { type, token } ) {
	const box =
		'wb:block wb:h-10 wb:w-10 wb:shrink-0 wb:rounded wb:border wb:border-gray-300';
	switch ( type ) {
		case 'colors':
			return (
				<span className={ box } style={ { background: token.color } } />
			);
		case 'gradients':
			return (
				<span
					className={ box }
					style={ { background: token.gradient } }
				/>
			);
		case 'fontSizes':
			return (
				<span
					className="wb:w-24 wb:shrink-0 wb:truncate"
					style={ { fontSize: token.size } }
				>
					Aa
				</span>
			);
		case 'spacing':
			return (
				<span
					className="wb:block wb:h-4 wb:max-w-24 wb:shrink-0 wb:bg-blue-200"
					style={ { width: token.size } }
				/>
			);
		case 'shadows':
			return (
				<span
					className="wb:block wb:h-10 wb:w-10 wb:shrink-0 wb:rounded wb:bg-white"
					style={ {
						boxShadow: shadowCss( token.shadow ) ?? undefined,
					} }
				/>
			);
	}
	return null;
}
