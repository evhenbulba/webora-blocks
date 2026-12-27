/**
 * WordPress dependencies
 */
import { URLInput, URLPopover } from '@wordpress/block-editor';
import {
	Button,
	TextControl,
	ToggleControl,
	ToolbarButton,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { link } from '@wordpress/icons';

/**
 * Internal dependencies
 */
import { isAllowedUrl, normalizeUrl, toggleNoopener } from '../editor/url';

/**
 * Link editing for a block toolbar, built from stable components only.
 *
 * @param {Object}   props            Props.
 * @param {string}   props.url        Current link.
 * @param {string}   props.linkTarget Current target.
 * @param {string}   props.rel        Current rel.
 * @param {Function} props.onChange   Receives changed attributes.
 * @return {Element} Toolbar button with popover.
 */
export function LinkToolbar( { url, linkTarget, rel, onChange } ) {
	const [ anchor, setAnchor ] = useState( null );
	const [ isOpen, setIsOpen ] = useState( false );
	const [ draft, setDraft ] = useState( '' );
	const [ hasError, setHasError ] = useState( false );

	const open = () => {
		setDraft( url ?? '' );
		setHasError( false );
		setIsOpen( true );
	};
	const submit = ( event ) => {
		event.preventDefault();
		const next = normalizeUrl( draft );
		if ( ! isAllowedUrl( next ) ) {
			setHasError( true );
			return;
		}
		onChange( { url: next || undefined } );
		setIsOpen( false );
	};

	return (
		<>
			<ToolbarButton
				ref={ setAnchor }
				icon={ link }
				label={ __( 'Link', 'webora-blocks' ) }
				isPressed={ !! url }
				onClick={ () => ( isOpen ? setIsOpen( false ) : open() ) }
			/>
			{ isOpen && (
				<URLPopover
					anchor={ anchor }
					onClose={ () => setIsOpen( false ) }
					focusOnMount="firstElement"
				>
					<form className="wb-link-form" onSubmit={ submit }>
						<URLInput
							__nextHasNoMarginBottom
							label={ __( 'URL', 'webora-blocks' ) }
							value={ draft }
							onChange={ setDraft }
						/>
						{ hasError && (
							<p role="alert" className="wb-link-form__error">
								{ __(
									'This link type is not allowed',
									'webora-blocks'
								) }
							</p>
						) }
						<Button type="submit" variant="primary">
							{ __( 'Apply', 'webora-blocks' ) }
						</Button>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Open in new tab', 'webora-blocks' ) }
							checked={ linkTarget === '_blank' }
							onChange={ ( checked ) =>
								onChange( {
									linkTarget: checked ? '_blank' : undefined,
									rel: toggleNoopener( rel, checked ),
								} )
							}
						/>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Link rel', 'webora-blocks' ) }
							value={ rel ?? '' }
							onChange={ ( next ) =>
								onChange( { rel: next || undefined } )
							}
						/>
						{ url && (
							<Button
								variant="link"
								isDestructive
								onClick={ () => {
									onChange( {
										url: undefined,
										linkTarget: undefined,
										rel: toggleNoopener( rel, false ),
									} );
									setIsOpen( false );
								} }
							>
								{ __( 'Remove link', 'webora-blocks' ) }
							</Button>
						) }
					</form>
				</URLPopover>
			) }
		</>
	);
}
