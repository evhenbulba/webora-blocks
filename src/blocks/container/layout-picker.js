/**
 * WordPress dependencies
 */
import { InnerBlocks } from '@wordpress/block-editor';
import { Button, Path, SVG } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { useWbStyle } from '../../editor/style-context';
import { getSchema } from '../../style-engine';
import { LAYOUTS } from './layouts';

// The clicked button disappears: keep the focus on the block.
const focusBlock = ( { currentTarget } ) =>
	currentTarget.closest( '.wp-block-webora-container' )?.focus();

const icon = ( boxes ) => (
	<SVG viewBox="0 0 48 48" width="48" height="48">
		<Path
			d={ boxes
				.map(
					( [ x, y, w, h ] ) =>
						`M${ x } ${ y }h${ w }v${ h }h-${ w }z`
				)
				.join( '' ) }
		/>
	</SVG>
);

/**
 * Appender of an empty container: a choice of starting layouts until the
 * container has a display value, then the usual "add block" button. As an
 * appender it keeps the inner blocks area mounted, so blocks can still be
 * dropped or pasted into the container.
 *
 * @return {Element} Appender.
 */
export function LayoutPicker() {
	const { own, merged, onChange } = useWbStyle();
	const [ skipped, setSkipped ] = useState( false );
	const hasLayout = Object.keys( merged.values?.display ?? {} ).length > 0;

	if ( skipped || hasLayout ) {
		return <InnerBlocks.ButtonBlockAppender />;
	}
	return (
		<div
			className="wb-layout-picker"
			role="group"
			aria-label={ __( 'Choose a layout', 'webora-blocks' ) }
		>
			<div className="wb-layout-picker__options">
				{ LAYOUTS.map( ( { name, title, boxes, values } ) => (
					<Button
						key={ name }
						className="wb-layout-picker__option"
						onClick={ ( event ) => {
							focusBlock( event );
							onChange( {
								...own,
								version: getSchema().version,
								values: { ...own.values, ...values },
							} );
						} }
					>
						{ icon( boxes ) }
						{ title }
					</Button>
				) ) }
			</div>
			<Button
				variant="link"
				onClick={ ( event ) => {
					focusBlock( event );
					setSkipped( true );
				} }
			>
				{ __( 'Skip', 'webora-blocks' ) }
			</Button>
		</div>
	);
}
