/**
 * WordPress dependencies
 */
import {
	BlockContextProvider,
	BlockPreview,
	useBlockProps,
	useInnerBlocksProps,
	Warning,
} from '@wordpress/block-editor';
import { useSelect } from '@wordpress/data';
import { useEffect, useMemo } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { StyleProvider } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';
import { LoopInspector } from './inspector';
import { DEFAULT_QUERY, TEMPLATE, nextQueryId, restQuery } from './query';

export default function Edit( props ) {
	const { attributes, setAttributes, clientId, context } = props;
	const { queryId, pagination, emptyText, moreText } = attributes;
	const query = useMemo(
		() => ( { ...DEFAULT_QUERY, ...attributes.query } ),
		[ attributes.query ]
	);
	const { styleRef, providerProps } = useWeboraBlock( props );

	const { posts, blocks, isNested, inSlider, nextId } = useSelect(
		( select ) => {
			const editor = select( 'core/block-editor' );
			const core = select( 'core' );
			// The template preview of an inherited query shows the latest posts.
			const shown = query.inherit ? DEFAULT_QUERY : query;
			const restBases = Object.fromEntries(
				(
					core.getTaxonomies( {
						type: shown.postType,
						per_page: -1,
					} ) ?? []
				).map( ( taxonomy ) => [ taxonomy.slug, taxonomy.rest_base ] )
			);
			return {
				posts: core.getEntityRecords(
					'postType',
					shown.postType,
					restQuery( shown, restBases, context?.postId )
				),
				blocks: editor.getBlocks( clientId ),
				isNested:
					editor.getBlockParentsByBlockName( clientId, 'webora/loop' )
						.length > 0,
				// Right in a slider, the posts are its slides.
				inSlider:
					editor.getBlockName(
						editor.getBlockRootClientId( clientId )
					) === 'webora/slider',
				nextId: nextQueryId( editor.getBlocks(), clientId ),
			};
		},
		[ query, clientId, context?.postId ]
	);

	useEffect( () => {
		if ( ! Number.isFinite( queryId ) ) {
			setAttributes( { queryId: nextId } );
		}
	}, [ queryId, nextId, setAttributes ] );

	const blockProps = useBlockProps( { ref: styleRef } );
	const first = posts?.[ 0 ];
	const innerBlocksProps = useInnerBlocksProps(
		{ className: 'wb-loop__item' },
		{ template: TEMPLATE }
	);

	if ( isNested ) {
		return (
			<div { ...blockProps }>
				<Warning>
					{ __(
						'A Loop Builder cannot be placed inside another Loop Builder.',
						'webora-blocks'
					) }
				</Warning>
			</div>
		);
	}

	return (
		<StyleProvider { ...providerProps }>
			<LoopInspector
				attributes={ attributes }
				setAttributes={ setAttributes }
				query={ query }
				inSlider={ inSlider }
			/>
			<div { ...blockProps }>
				<BlockContextProvider
					value={ {
						postId: first?.id,
						postType: first?.type ?? query.postType,
					} }
				>
					<div { ...innerBlocksProps } />
				</BlockContextProvider>
				{ ( posts ?? [] ).slice( 1 ).map( ( post ) => (
					<BlockContextProvider
						key={ post.id }
						value={ { postId: post.id, postType: post.type } }
					>
						<div className="wb-loop__item">
							<BlockPreview blocks={ blocks } />
						</div>
					</BlockContextProvider>
				) ) }
				{ posts && posts.length === 0 && (
					<p className="wb-loop__empty">
						{ emptyText ||
							__( 'No posts found.', 'webora-blocks' ) }
					</p>
				) }
				{ ! inSlider && pagination === 'load-more' && (
					<p className="wb-loop__pagination">
						<span className="wb-loop__more">
							{ moreText || __( 'Load more', 'webora-blocks' ) }
						</span>
					</p>
				) }
				{ ! inSlider &&
					pagination !== 'none' &&
					pagination !== 'load-more' && (
						<p className="wb-loop__pagination">
							{ pagination === 'numbers'
								? '1 2 3'
								: __(
										'Previous page / Next page',
										'webora-blocks'
									) }
						</p>
					) }
			</div>
		</StyleProvider>
	);
}
