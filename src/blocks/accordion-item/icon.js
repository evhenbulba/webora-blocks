/**
 * Internal dependencies
 */
import { IconPreview } from '../../icons';

const NAMES = { chevron: 'chevron-down', plus: 'plus' };

/**
 * Editor copy of the icon the PHP decorator adds to the summary.
 *
 * @param {Object} props      Props.
 * @param {string} props.icon chevron, plus or none.
 * @return {Element|null} Icon.
 */
export function AccordionIcon( { icon } ) {
	if ( ! NAMES[ icon ] ) {
		return null;
	}
	return (
		<span
			className={ `wb-accordion__icon wb-accordion__icon--${ icon }` }
			aria-hidden="true"
		>
			<IconPreview name={ NAMES[ icon ] } />
		</span>
	);
}
