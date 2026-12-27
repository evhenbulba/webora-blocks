/**
 * WordPress dependencies
 */
import { store as blockEditorStore } from '@wordpress/block-editor';
import { useDispatch, useRegistry, useSelect } from '@wordpress/data';
import { useCallback, useMemo } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { store as noticesStore } from '@wordpress/notices';

/**
 * Internal dependencies
 */
import LibraryBrowser from './library-browser';
import {
	MY_PATTERNS,
	insertTarget,
	patternBlocks,
	userPatterns,
	weboraCategories,
	weboraPatterns,
} from './patterns';

export default function LibraryModal( { onClose } ) {
	const { categories, patterns, records } = useSelect( ( select ) => {
		const core = select( 'core' );
		return {
			categories: core.getBlockPatternCategories(),
			patterns: core.getBlockPatterns(),
			records: core.getEntityRecords( 'postType', 'wp_block', {
				per_page: -1,
			} ),
		};
	}, [] );
	const shownCategories = useMemo(
		() => [
			...weboraCategories( categories ),
			{ name: MY_PATTERNS, label: __( 'My patterns', 'webora-blocks' ) },
		],
		[ categories ]
	);
	const shownPatterns = useMemo(
		() => [ ...weboraPatterns( patterns ), ...userPatterns( records ) ],
		[ patterns, records ]
	);

	const registry = useRegistry();
	const { insertBlocks, replaceBlocks, selectBlock } =
		useDispatch( blockEditorStore );
	const { createSuccessNotice } = useDispatch( noticesStore );
	const onInsert = useCallback(
		( pattern ) => {
			const blocks = patternBlocks( pattern );
			const { getSelectedBlock, getBlockRootClientId, getBlockIndex } =
				registry.select( blockEditorStore );
			const selected = getSelectedBlock();
			const target = selected
				? insertTarget(
						selected,
						getBlockRootClientId( selected.clientId ),
						getBlockIndex( selected.clientId )
					)
				: insertTarget( null );
			if ( target.type === 'replace' ) {
				replaceBlocks( target.clientId, blocks );
			} else if ( target.type === 'insert' ) {
				insertBlocks( blocks, target.index, target.rootClientId );
			} else {
				insertBlocks( blocks );
			}
			onClose();
			if ( blocks[ 0 ] ) {
				selectBlock( blocks[ 0 ].clientId, 0 );
			}
			createSuccessNotice(
				sprintf(
					/* translators: %s: pattern title. */
					__( 'Pattern "%s" inserted.', 'webora-blocks' ),
					pattern.title
				),
				{ type: 'snackbar', id: 'webora-library-inserted' }
			);
		},
		[
			registry,
			insertBlocks,
			replaceBlocks,
			selectBlock,
			createSuccessNotice,
			onClose,
		]
	);

	return (
		<LibraryBrowser
			categories={ shownCategories }
			patterns={ shownPatterns }
			isLoading={ ! patterns }
			onInsert={ onInsert }
			onClose={ onClose }
		/>
	);
}
