/**
 * WordPress dependencies
 */
import { RichText, useBlockProps } from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { TextAlignToolbar, TextInspector } from '../../controls';
import { StyleProvider } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';
import { DynamicText, useDynamicField } from '../../dynamic/use-dynamic-value';

export default function Edit( props ) {
	const { attributes, setAttributes, mergeBlocks, onReplace, onRemove } =
		props;
	const { styleRef, providerProps } = useWeboraBlock( props );
	const blockProps = useBlockProps( { ref: styleRef } );
	const dynamicContent = useDynamicField( props, 'content' );

	return (
		<StyleProvider { ...providerProps }>
			<TextAlignToolbar />
			<TextInspector />
			{ dynamicContent ? (
				<p { ...blockProps }>
					<DynamicText field={ dynamicContent } />
				</p>
			) : (
				<RichText
					identifier="content"
					tagName="p"
					{ ...blockProps }
					value={ attributes.content }
					onChange={ ( value ) =>
						setAttributes( { content: value } )
					}
					onMerge={ mergeBlocks }
					onReplace={ onReplace }
					onRemove={ onRemove }
					placeholder={ __( 'Type text…', 'webora-blocks' ) }
				/>
			) }
		</StyleProvider>
	);
}
