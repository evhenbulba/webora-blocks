/**
 * WordPress dependencies
 */
import { createHigherOrderComponent } from '@wordpress/compose';
import { addFilter } from '@wordpress/hooks';

/**
 * Internal dependencies
 */
import { DynamicControls } from './controls';
import { FIELDS } from './sources';

const withDynamicData = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => (
		<>
			<BlockEdit { ...props } />
			{ FIELDS[ props.name ] && props.isSelected && (
				<DynamicControls { ...props } />
			) }
		</>
	),
	'withDynamicData'
);

addFilter( 'editor.BlockEdit', 'webora-blocks/dynamic-data', withDynamicData );
