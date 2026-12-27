/**
 * WordPress dependencies
 */
import {
	BlockControls,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import { SelectControl, ToolbarDropdownMenu } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import {
	headingLevel1,
	headingLevel2,
	headingLevel3,
	headingLevel4,
	headingLevel5,
	headingLevel6,
} from '@wordpress/icons';

/**
 * Internal dependencies
 */
import { TextAlignToolbar, TextInspector } from '../../controls';
import { StyleProvider } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';
import { DynamicText, useDynamicField } from '../../dynamic/use-dynamic-value';
import { HEADING_LEVELS, HEADING_TAGS, resolveHeadingTag } from './constants';

const LEVEL_ICONS = {
	1: headingLevel1,
	2: headingLevel2,
	3: headingLevel3,
	4: headingLevel4,
	5: headingLevel5,
	6: headingLevel6,
};

export default function Edit( props ) {
	const { attributes, setAttributes, mergeBlocks, onReplace, onRemove } =
		props;
	const { content, level, tagName } = attributes;
	const { styleRef, providerProps } = useWeboraBlock( props );
	const blockProps = useBlockProps( { ref: styleRef } );
	const dynamicContent = useDynamicField( props, 'content' );
	const TagName = resolveHeadingTag( level, tagName );

	return (
		<StyleProvider { ...providerProps }>
			<BlockControls group="block">
				<ToolbarDropdownMenu
					icon={ LEVEL_ICONS[ level ] ?? headingLevel2 }
					label={ __( 'Change level', 'webora-blocks' ) }
					controls={ HEADING_LEVELS.map( ( item ) => ( {
						title: sprintf(
							/* translators: %d: heading level, 1-6. */
							__( 'Heading %d', 'webora-blocks' ),
							item
						),
						icon: LEVEL_ICONS[ item ],
						isActive: item === level,
						onClick: () => setAttributes( { level: item } ),
					} ) ) }
				/>
			</BlockControls>
			<TextAlignToolbar />
			<TextInspector
				advanced={
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'HTML element', 'webora-blocks' ) }
						value={ tagName }
						options={ [
							{
								value: '',
								label: __( 'Heading level', 'webora-blocks' ),
							},
							...HEADING_TAGS.map( ( tag ) => ( {
								value: tag,
								label: `<${ tag }>`,
							} ) ),
						] }
						onChange={ ( next ) =>
							setAttributes( { tagName: next } )
						}
					/>
				}
			/>
			{ dynamicContent ? (
				<TagName { ...blockProps }>
					<DynamicText field={ dynamicContent } />
				</TagName>
			) : (
				<RichText
					identifier="content"
					tagName={ TagName }
					{ ...blockProps }
					value={ content }
					onChange={ ( value ) =>
						setAttributes( { content: value } )
					}
					onMerge={ mergeBlocks }
					onReplace={ onReplace }
					onRemove={ onRemove }
					placeholder={ __( 'Heading', 'webora-blocks' ) }
				/>
			) }
		</StyleProvider>
	);
}
