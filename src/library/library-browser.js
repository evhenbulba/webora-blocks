/**
 * WordPress dependencies
 */
import { BlockPreview } from '@wordpress/block-editor';
import {
	Button,
	Modal,
	NavigableMenu,
	SearchControl,
	Spinner,
} from '@wordpress/components';
import { useAsyncList } from '@wordpress/compose';
import { useMemo, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { filterPatterns, patternBlocks } from './patterns';

function Preview( { pattern } ) {
	const blocks = useMemo( () => patternBlocks( pattern ), [ pattern ] );
	return (
		<BlockPreview
			blocks={ blocks }
			viewportWidth={ pattern.viewportWidth || 1200 }
		/>
	);
}

export default function LibraryBrowser( {
	categories,
	patterns,
	isLoading = false,
	onInsert,
	onClose,
} ) {
	const [ category, setCategory ] = useState( categories[ 0 ]?.name );
	const [ search, setSearch ] = useState( '' );
	const shown = useMemo(
		() => filterPatterns( patterns, { category, search } ),
		[ patterns, category, search ]
	);
	// Previews are heavy: render them one after another.
	const rendered = useAsyncList( shown );

	return (
		<Modal
			title={ __( 'Webora Library', 'webora-blocks' ) }
			onRequestClose={ onClose }
			className="wb-library"
			isFullScreen
		>
			<div className="wb-library__layout">
				<NavigableMenu
					className="wb-library__categories"
					orientation="vertical"
					aria-label={ __( 'Pattern categories', 'webora-blocks' ) }
				>
					{ categories.map( ( { name, label } ) => (
						<Button
							key={ name }
							__next40pxDefaultSize
							isPressed={ ! search && name === category }
							onClick={ () => {
								setCategory( name );
								setSearch( '' );
							} }
						>
							{ label }
						</Button>
					) ) }
				</NavigableMenu>
				<div className="wb-library__main">
					<SearchControl
						__nextHasNoMarginBottom
						label={ __( 'Search patterns', 'webora-blocks' ) }
						value={ search }
						onChange={ setSearch }
					/>
					{ isLoading && <Spinner /> }
					{ ! isLoading && ! shown.length && (
						<p className="wb-library__empty">
							{ __( 'No patterns found.', 'webora-blocks' ) }
						</p>
					) }
					<ul className="wb-library__grid">
						{ shown.map( ( pattern ) => (
							<li
								key={ pattern.name }
								className="wb-library__item"
							>
								<Button
									className="wb-library__insert"
									label={ sprintf(
										/* translators: %s: pattern title. */
										__( 'Insert %s', 'webora-blocks' ),
										pattern.title
									) }
									showTooltip={ false }
									onClick={ () => onInsert( pattern ) }
								/>
								<div
									className="wb-library__preview"
									aria-hidden="true"
								>
									{ rendered.includes( pattern ) && (
										<Preview pattern={ pattern } />
									) }
								</div>
								<span className="wb-library__title">
									{ pattern.title }
								</span>
							</li>
						) ) }
					</ul>
				</div>
			</div>
		</Modal>
	);
}
