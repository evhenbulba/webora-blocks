/**
 * WordPress dependencies
 */
import { AlignmentControl, BlockControls } from '@wordpress/block-editor';

/**
 * Internal dependencies
 */
import { useWbStyle } from '../editor/style-context';

/**
 * Toolbar alignment bound to wbStyle textAlign for the current device, so the
 * toolbar and the inspector always show the same value.
 *
 * @return {Element} Block toolbar control.
 */
export function TextAlignToolbar() {
	const { get, inherited, set } = useWbStyle();
	return (
		<BlockControls group="block">
			<AlignmentControl
				value={ get( 'textAlign' ) ?? inherited( 'textAlign' ) }
				onChange={ ( value ) => set( 'textAlign', value ) }
			/>
		</BlockControls>
	);
}
