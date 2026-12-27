/**
 * WordPress dependencies
 */
import { InspectorControls, useBlockProps } from '@wordpress/block-editor';
import { ResizableBox } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { StylePanel } from '../../controls';
import { StyleProvider, useWbStyle } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';

function SpacerHandle() {
	const { set } = useWbStyle();
	return (
		<ResizableBox
			className="wb-spacer-handle"
			size={ { width: '100%', height: '100%' } }
			minHeight={ 1 }
			enable={ { bottom: true } }
			showHandle
			onResizeStop={ ( event, direction, element ) =>
				set( 'height', `${ Math.round( element.offsetHeight ) }px` )
			}
		/>
	);
}

export default function Edit( props ) {
	const { styleRef, providerProps } = useWeboraBlock( props );
	const blockProps = useBlockProps( { ref: styleRef } );
	return (
		<StyleProvider { ...providerProps }>
			<InspectorControls group="styles">
				<StylePanel
					title={ __( 'Dimensions', 'webora-blocks' ) }
					props={ [ 'height' ] }
					initialOpen
				/>
			</InspectorControls>
			<div { ...blockProps }>
				<SpacerHandle />
			</div>
		</StyleProvider>
	);
}
