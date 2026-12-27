/**
 * WordPress dependencies
 */
import { Button, Notice, TextControl } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { useMemo, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { store } from '../presets/store';

/**
 * Number of different properties a style sets in values and states.
 *
 * @param {Object} style Preset style.
 * @return {number} Count.
 */
export function countProperties( style ) {
	const names = new Set( Object.keys( style?.values ?? {} ) );
	for ( const group of Object.values( style?.states ?? {} ) ) {
		Object.keys( group ?? {} ).forEach( ( name ) => names.add( name ) );
	}
	return names.size;
}

function PresetRow( { preset, run } ) {
	const { updatePreset, duplicatePreset, deletePreset } =
		useDispatch( store );
	const [ name, setName ] = useState( null );
	const count = countProperties( preset.style );

	const rename = async ( event ) => {
		event.preventDefault();
		const renamed = await run(
			() => updatePreset( preset.id, { name }, preset.revision ),
			__( 'Preset renamed.', 'webora-blocks' )
		);
		if ( renamed ) {
			setName( null );
		}
	};
	const remove = () => {
		// eslint-disable-next-line no-alert
		const confirmed = window.confirm(
			__(
				'Delete this preset? Blocks that use this preset keep only their own styles.',
				'webora-blocks'
			)
		);
		if ( confirmed ) {
			run(
				() => deletePreset( preset.id, preset.revision ),
				__( 'Preset deleted.', 'webora-blocks' )
			);
		}
	};

	if ( name !== null ) {
		return (
			<li className="wb:rounded wb:border wb:border-gray-200 wb:bg-white wb:p-3">
				<form
					className="wb:flex wb:items-end wb:gap-2"
					onSubmit={ rename }
				>
					<div className="wb:grow">
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Preset name', 'webora-blocks' ) }
							value={ name }
							onChange={ setName }
						/>
					</div>
					<Button
						variant="primary"
						type="submit"
						disabled={ ! name.trim() }
					>
						{ __( 'Save', 'webora-blocks' ) }
					</Button>
					<Button
						variant="tertiary"
						onClick={ () => setName( null ) }
					>
						{ __( 'Cancel', 'webora-blocks' ) }
					</Button>
				</form>
			</li>
		);
	}
	return (
		<li className="wb:flex wb:flex-wrap wb:items-center wb:gap-3 wb:rounded wb:border wb:border-gray-200 wb:bg-white wb:p-3">
			<div className="wb:flex wb:grow wb:flex-col">
				<strong>{ preset.name }</strong>
				<span className="wb:text-gray-600">
					<code>{ preset.id }</code> ·{ ' ' }
					<span>
						{ sprintf(
							/* translators: %d: number of style properties. */
							_n(
								'%d property',
								'%d properties',
								count,
								'webora-blocks'
							),
							count
						) }
					</span>
				</span>
			</div>
			<Button
				variant="secondary"
				size="compact"
				onClick={ () => setName( preset.name ) }
			>
				{ __( 'Rename', 'webora-blocks' ) }
			</Button>
			<Button
				variant="secondary"
				size="compact"
				onClick={ () =>
					run(
						() => duplicatePreset( preset.id ),
						__( 'Preset duplicated.', 'webora-blocks' )
					)
				}
			>
				{ __( 'Duplicate', 'webora-blocks' ) }
			</Button>
			<Button
				variant="tertiary"
				size="compact"
				isDestructive
				onClick={ remove }
			>
				{ __( 'Delete', 'webora-blocks' ) }
			</Button>
		</li>
	);
}

export function PresetsApp( { blocks } ) {
	const presets = useSelect( ( select ) => select( store ).getPresets(), [] );
	const [ notice, setNotice ] = useState( null );
	const groups = useMemo( () => {
		const byBlock = {};
		for ( const preset of presets ) {
			byBlock[ preset.block ] = [
				...( byBlock[ preset.block ] ?? [] ),
				preset,
			];
		}
		const title = ( block ) => blocks[ block ] ?? block;
		return Object.entries( byBlock ).sort( ( [ a ], [ b ] ) =>
			title( a ).localeCompare( title( b ) )
		);
	}, [ presets, blocks ] );

	const run = async ( action, message ) => {
		try {
			await action();
			setNotice( { status: 'success', message } );
			return true;
		} catch ( error ) {
			setNotice( {
				status: 'error',
				message:
					error?.data?.errors?.name ??
					error?.message ??
					__( 'The request failed.', 'webora-blocks' ),
			} );
			return false;
		}
	};

	return (
		<div className="wb:flex wb:max-w-5xl wb:flex-col wb:gap-4">
			<h1>{ __( 'Style Presets', 'webora-blocks' ) }</h1>
			<p>
				{ __(
					'A preset is a saved set of block styles. Blocks linked to a preset change when the preset changes; values set on a block override it.',
					'webora-blocks'
				) }
			</p>
			{ notice && (
				<Notice
					status={ notice.status }
					onRemove={ () => setNotice( null ) }
				>
					{ notice.message }
				</Notice>
			) }
			{ groups.length === 0 && (
				<p>
					{ __(
						'No presets yet. Select a Webora block in the editor and use "Save as new preset" in its Styles tab.',
						'webora-blocks'
					) }
				</p>
			) }
			{ groups.map( ( [ block, list ] ) => (
				<section key={ block } className="wb:flex wb:flex-col wb:gap-2">
					<h2>{ blocks[ block ] ?? block }</h2>
					<ul className="wb:flex wb:flex-col wb:gap-2">
						{ list.map( ( preset ) => (
							<PresetRow
								key={ preset.id }
								preset={ preset }
								run={ run }
							/>
						) ) }
					</ul>
				</section>
			) ) }
		</div>
	);
}
