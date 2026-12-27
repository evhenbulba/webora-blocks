/**
 * WordPress dependencies
 */
import {
	Button,
	ComboboxControl,
	Modal,
	Notice,
	PanelBody,
	TextControl,
} from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { useMemo, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { store } from './store';

const hasValues = ( style ) =>
	Object.keys( style?.values ?? {} ).length > 0 ||
	Object.keys( style?.states ?? {} ).length > 0;

const messageOf = ( error ) =>
	error?.data?.errors?.name ??
	error?.message ??
	__( 'The request failed.', 'webora-blocks' );

/**
 * "Style preset" panel of a Webora block.
 *
 * @param {Object}      props               Props.
 * @param {string}      props.blockName     Block name.
 * @param {string}      props.id            Value of the wbPreset attribute.
 * @param {Object|null} props.preset        Linked preset of this block type.
 * @param {boolean}     props.missing       Whether the linked id is unknown.
 * @param {Function}    props.setAttributes Block setAttributes.
 * @param {Object}      props.wbStyle       Block's own style (overrides).
 * @param {Object}      props.mergedStyle   Own style merged over the preset.
 * @return {Element} Panel.
 */
export function PresetPanel( {
	blockName,
	id,
	preset,
	missing,
	setAttributes,
	wbStyle,
	mergedStyle,
} ) {
	const presets = useSelect( ( select ) => select( store ).getPresets(), [] );
	const canManage = useSelect(
		( select ) => select( store ).canManage(),
		[]
	);
	const { createPreset, updatePreset } = useDispatch( store );
	const [ naming, setNaming ] = useState( false );
	const [ name, setName ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( null );
	const options = useMemo(
		() =>
			presets
				.filter( ( item ) => item.block === blockName )
				.map( ( item ) => ( { value: item.id, label: item.name } ) ),
		[ presets, blockName ]
	);
	const overrides = hasValues( wbStyle );

	const run = async ( action ) => {
		setBusy( true );
		setError( null );
		try {
			await action();
			return true;
		} catch ( requestError ) {
			setError( messageOf( requestError ) );
			return false;
		} finally {
			setBusy( false );
		}
	};

	const saveNew = async ( event ) => {
		event.preventDefault();
		const saved = await run( async () => {
			const created = await createPreset( {
				name,
				block: blockName,
				style: mergedStyle,
			} );
			setAttributes( { wbPreset: created.id, wbStyle: {} } );
		} );
		if ( saved ) {
			setNaming( false );
			setName( '' );
		}
	};

	const update = () => {
		// eslint-disable-next-line no-alert
		const confirmed = window.confirm(
			__(
				'This changes every block that uses the preset. Undo in the editor does not revert the preset.',
				'webora-blocks'
			)
		);
		if ( confirmed ) {
			run( async () => {
				await updatePreset(
					id,
					{ style: mergedStyle },
					preset.revision
				);
				setAttributes( { wbStyle: {} } );
			} );
		}
	};

	return (
		<PanelBody title={ __( 'Style preset', 'webora-blocks' ) } initialOpen>
			{ missing && (
				<Notice
					status="warning"
					isDismissible={ false }
					actions={ [
						{
							label: __( 'Remove link', 'webora-blocks' ),
							onClick: () => setAttributes( { wbPreset: '' } ),
						},
					] }
				>
					{ sprintf(
						/* translators: %s: preset id. */
						__(
							'The preset "%s" no longer exists. The block uses only its own styles.',
							'webora-blocks'
						),
						id
					) }
				</Notice>
			) }
			{ error && ! naming && (
				<Notice status="error" onRemove={ () => setError( null ) }>
					{ error }
				</Notice>
			) }
			<ComboboxControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Preset', 'webora-blocks' ) }
				help={ __(
					'Changes to a preset apply to every block that uses it. Values set on the block override it.',
					'webora-blocks'
				) }
				value={ preset ? id : null }
				options={ options }
				onChange={ ( next ) =>
					setAttributes( { wbPreset: next ?? '' } )
				}
			/>
			<div className="wb-preset-panel__actions">
				{ canManage && (
					<Button
						variant="secondary"
						size="compact"
						disabled={ busy }
						onClick={ () => setNaming( true ) }
					>
						{ __( 'Save as new preset', 'webora-blocks' ) }
					</Button>
				) }
				{ canManage && preset && (
					<Button
						variant="secondary"
						size="compact"
						isBusy={ busy }
						disabled={ ! overrides || busy }
						onClick={ update }
					>
						{ __( 'Update preset', 'webora-blocks' ) }
					</Button>
				) }
				{ preset && (
					<Button
						variant="tertiary"
						size="compact"
						disabled={ ! overrides }
						onClick={ () => setAttributes( { wbStyle: {} } ) }
					>
						{ __( 'Reset overrides', 'webora-blocks' ) }
					</Button>
				) }
				{ preset && (
					<Button
						variant="tertiary"
						size="compact"
						onClick={ () =>
							setAttributes( {
								wbPreset: '',
								wbStyle: mergedStyle,
							} )
						}
					>
						{ __( 'Detach', 'webora-blocks' ) }
					</Button>
				) }
			</div>
			{ naming && (
				<Modal
					title={ __( 'Save as new preset', 'webora-blocks' ) }
					size="small"
					onRequestClose={ () => setNaming( false ) }
				>
					<form onSubmit={ saveNew }>
						{ error && (
							<Notice status="error" isDismissible={ false }>
								{ error }
							</Notice>
						) }
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Name', 'webora-blocks' ) }
							value={ name }
							onChange={ setName }
						/>
						<div className="wb-preset-panel__actions">
							<Button
								variant="primary"
								type="submit"
								isBusy={ busy }
								disabled={ busy || ! name.trim() }
							>
								{ __( 'Save preset', 'webora-blocks' ) }
							</Button>
							<Button
								variant="tertiary"
								onClick={ () => setNaming( false ) }
							>
								{ __( 'Cancel', 'webora-blocks' ) }
							</Button>
						</div>
					</form>
				</Modal>
			) }
		</PanelBody>
	);
}
