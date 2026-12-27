/**
 * WordPress dependencies
 */
import { Button } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { ScaleGenerator } from './scale-generator';
import { LIMIT, errorsFor, tokenValue } from './state';
import { TokenForm } from './token-form';
import { TokenPreview } from './token-preview';

export function TokenSection( { type, tokens, errors, dispatch } ) {
	const [ editing, setEditing ] = useState( null );
	const slugs = ( except ) =>
		tokens
			.filter( ( token, index ) => index !== except )
			.map( ( token ) => token.slug );

	return (
		<div className="wb:flex wb:flex-col wb:gap-3 wb:py-4">
			{ ( type === 'spacing' || type === 'fontSizes' ) && (
				<ScaleGenerator
					type={ type }
					hasTokens={ tokens.length > 0 }
					onApply={ ( scale ) =>
						dispatch( {
							type: 'replace',
							tokenType: type,
							tokens: scale,
						} )
					}
				/>
			) }
			{ errors?.[ type ] && (
				<p role="alert" className="wb:text-red-700">
					{ errors[ type ] }
				</p>
			) }
			{ tokens.length === 0 && editing !== 'new' && (
				<p>
					{ __(
						'No tokens yet. Theme presets stay available in the editor.',
						'webora-blocks'
					) }
				</p>
			) }
			<ul className="wb:flex wb:flex-col wb:gap-2">
				{ tokens.map( ( token, index ) =>
					editing === index ? (
						<li key={ token.slug }>
							<TokenForm
								type={ type }
								token={ token }
								takenSlugs={ slugs( index ) }
								onSave={ ( next ) => {
									dispatch( {
										type: 'update',
										tokenType: type,
										index,
										token: next,
									} );
									setEditing( null );
								} }
								onCancel={ () => setEditing( null ) }
							/>
						</li>
					) : (
						<li
							key={ token.slug }
							className="wb:flex wb:items-center wb:gap-4 wb:rounded wb:border wb:border-gray-200 wb:bg-white wb:p-3"
						>
							<TokenPreview type={ type } token={ token } />
							<div className="wb:flex wb:min-w-0 wb:grow wb:flex-col">
								<strong>{ token.name }</strong>
								<code className="wb:truncate">
									{ `webora-${ token.slug }` } ·{ ' ' }
									{ tokenValue( type, token ) }
								</code>
								{ errorsFor( errors, type, index ).map(
									( message ) => (
										<span
											key={ message }
											role="alert"
											className="wb:text-red-700"
										>
											{ message }
										</span>
									)
								) }
							</div>
							<Button
								size="small"
								variant="tertiary"
								disabled={ index === 0 }
								onClick={ () =>
									dispatch( {
										type: 'move',
										tokenType: type,
										index,
										offset: -1,
									} )
								}
							>
								{ __( 'Move up', 'webora-blocks' ) }
							</Button>
							<Button
								size="small"
								variant="tertiary"
								disabled={ index === tokens.length - 1 }
								onClick={ () =>
									dispatch( {
										type: 'move',
										tokenType: type,
										index,
										offset: 1,
									} )
								}
							>
								{ __( 'Move down', 'webora-blocks' ) }
							</Button>
							<Button
								size="small"
								variant="secondary"
								onClick={ () => setEditing( index ) }
							>
								{ __( 'Edit', 'webora-blocks' ) }
							</Button>
							<Button
								size="small"
								variant="secondary"
								isDestructive
								onClick={ () => {
									if (
										// eslint-disable-next-line no-alert -- native, accessible; ConfirmDialog is experimental in WP 6.6.
										window.confirm(
											__(
												'Delete this token? Blocks that use it will lose this value.',
												'webora-blocks'
											)
										)
									) {
										dispatch( {
											type: 'remove',
											tokenType: type,
											index,
										} );
									}
								} }
							>
								{ __( 'Delete', 'webora-blocks' ) }
							</Button>
						</li>
					)
				) }
			</ul>
			{ editing === 'new' ? (
				<TokenForm
					type={ type }
					takenSlugs={ slugs( -1 ) }
					onSave={ ( token ) => {
						dispatch( { type: 'add', tokenType: type, token } );
						setEditing( null );
					} }
					onCancel={ () => setEditing( null ) }
				/>
			) : (
				<div className="wb:flex wb:items-center wb:gap-3">
					<Button
						variant="secondary"
						disabled={ tokens.length >= LIMIT }
						onClick={ () => setEditing( 'new' ) }
					>
						{ __( 'Add token', 'webora-blocks' ) }
					</Button>
					{ tokens.length >= LIMIT && (
						<span>
							{ sprintf(
								/* translators: %d: maximum number of tokens per type. */
								__(
									'Limit of %d tokens reached.',
									'webora-blocks'
								),
								LIMIT
							) }
						</span>
					) }
				</div>
			) }
		</div>
	);
}
