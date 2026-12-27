/**
 * WordPress dependencies
 */
import {
	Button,
	CheckboxControl,
	Notice,
	SelectControl,
} from '@wordpress/components';
import { useInstanceId } from '@wordpress/compose';
import { useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { CustomIconSvg } from '../icons/icon-svg';
import { exportDesign, previewImport, runImport } from './api';
import { countProperties } from './presets-app';
import { TYPES, tokenValue } from './state';
import { TokenPreview } from './token-preview';
import * as transfer from './transfer';

const TYPE_TITLES = {
	colors: __( 'Colors', 'webora-blocks' ),
	gradients: __( 'Gradients', 'webora-blocks' ),
	fontSizes: __( 'Font sizes', 'webora-blocks' ),
	spacing: __( 'Spacing', 'webora-blocks' ),
	shadows: __( 'Shadows', 'webora-blocks' ),
};

const STATUS_LABELS = {
	new: __( 'New', 'webora-blocks' ),
	identical: __( 'Identical', 'webora-blocks' ),
	conflict: __( 'Conflict', 'webora-blocks' ),
	invalid: __( 'Invalid', 'webora-blocks' ),
};

const messageOf = ( error ) =>
	error?.message ?? __( 'The request failed.', 'webora-blocks' );

const properties = ( style ) => {
	const count = countProperties( style );
	return sprintf(
		/* translators: %d: number of style properties. */
		_n( '%d property', '%d properties', count, 'webora-blocks' ),
		count
	);
};

function ExportPanel( { counts, host } ) {
	const [ parts, setParts ] = useState( {
		tokens: true,
		presets: true,
		breakpoints: true,
		icons: true,
	} );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( null );

	const download = async () => {
		setBusy( true );
		setError( null );
		try {
			const file = await exportDesign( parts );
			transfer.downloadJson(
				file,
				transfer.exportFileName( host, file.exportedAt )
			);
		} catch ( requestError ) {
			setError( messageOf( requestError ) );
		} finally {
			setBusy( false );
		}
	};

	return (
		<section className="wb:flex wb:flex-col wb:gap-3">
			<h2>{ __( 'Export', 'webora-blocks' ) }</h2>
			<p>
				{ __(
					'Download the design tokens, style presets, breakpoints and custom icons of this site as a JSON file.',
					'webora-blocks'
				) }
			</p>
			<CheckboxControl
				__nextHasNoMarginBottom
				label={ sprintf(
					/* translators: %d: number of design tokens. */
					__( 'Design tokens (%d)', 'webora-blocks' ),
					counts.tokens
				) }
				checked={ parts.tokens }
				onChange={ ( tokens ) => setParts( { ...parts, tokens } ) }
			/>
			<CheckboxControl
				__nextHasNoMarginBottom
				label={ sprintf(
					/* translators: %d: number of style presets. */
					__( 'Style presets (%d)', 'webora-blocks' ),
					counts.presets
				) }
				checked={ parts.presets }
				onChange={ ( presets ) => setParts( { ...parts, presets } ) }
			/>
			<CheckboxControl
				__nextHasNoMarginBottom
				label={ __( 'Breakpoints', 'webora-blocks' ) }
				checked={ parts.breakpoints }
				onChange={ ( breakpoints ) =>
					setParts( { ...parts, breakpoints } )
				}
			/>
			<CheckboxControl
				__nextHasNoMarginBottom
				label={ sprintf(
					/* translators: %d: number of custom icons. */
					__( 'Custom icons (%d)', 'webora-blocks' ),
					counts.icons
				) }
				checked={ parts.icons }
				onChange={ ( icons ) => setParts( { ...parts, icons } ) }
			/>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<div>
				<Button
					variant="primary"
					isBusy={ busy }
					disabled={
						busy || ! Object.values( parts ).some( Boolean )
					}
					onClick={ download }
				>
					{ __( 'Download', 'webora-blocks' ) }
				</Button>
			</div>
		</section>
	);
}

function PlanRow( { item, decide, preview, value, current, currentPreview } ) {
	return (
		<li className="wb:flex wb:flex-wrap wb:items-center wb:gap-3 wb:rounded wb:border wb:border-gray-200 wb:bg-white wb:p-3">
			{ preview }
			<div className="wb:flex wb:grow wb:flex-col">
				<strong>{ item.name }</strong>
				<span className="wb:text-gray-600">
					<code>{ item.key }</code>
					{ value && ` · ${ value }` }
				</span>
				{ item.status === 'conflict' && current && (
					<span className="wb:text-gray-600">
						{ sprintf(
							/* translators: %s: current value on this site. */
							__( 'On this site: %s', 'webora-blocks' ),
							current
						) }
						{ currentPreview }
					</span>
				) }
				{ ( item.errors ?? [] ).map( ( error ) => (
					<span key={ error } className="wb:text-red-700">
						{ error }
					</span>
				) ) }
			</div>
			<span className="wb:rounded wb:bg-gray-100 wb:px-2 wb:py-1">
				{ STATUS_LABELS[ item.status ] }
			</span>
			{ item.status === 'new' && (
				<CheckboxControl
					__nextHasNoMarginBottom
					label={ __( 'Add', 'webora-blocks' ) }
					checked={ item.decision === 'add' }
					onChange={ ( checked ) =>
						decide( { [ item.key ]: checked ? 'add' : 'skip' } )
					}
				/>
			) }
			{ item.status === 'conflict' && (
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					hideLabelFromVision
					label={ sprintf(
						/* translators: %s: token or preset name. */
						__( 'Action for %s', 'webora-blocks' ),
						item.name
					) }
					value={ item.decision }
					options={ [
						{ value: 'keep', label: __( 'Keep', 'webora-blocks' ) },
						{
							value: 'replace',
							label: __( 'Replace', 'webora-blocks' ),
						},
					] }
					onChange={ ( decision ) =>
						decide( { [ item.key ]: decision } )
					}
				/>
			) }
		</li>
	);
}

/**
 * Tablet and phone widths, for example "Tablet 900px, phone 600px".
 *
 * @param {Object} values { tablet, mobile }.
 * @return {string} Text.
 */
const breakpointsValue = ( values ) =>
	sprintf(
		/* translators: 1: tablet width, 2: phone width. */
		__( 'Tablet %1$dpx, phone %2$dpx', 'webora-blocks' ),
		values.tablet,
		values.mobile
	);

// Icons take the text size; this makes them as large as token previews.
const IconThumbnail = ( { icon } ) => (
	<span className="wb:flex wb:text-3xl">
		<CustomIconSvg icon={ icon } />
	</span>
);

/**
 * Every item of a plan.
 *
 * @param {Object} plan Import plan.
 * @return {Object[]} Items.
 */
const planItems = ( plan ) => [
	...plan.tokens,
	...plan.presets,
	...( plan.breakpoints ?? [] ),
	...( plan.icons ?? [] ),
];

function PreviewPlan( { plan, blocks, decide } ) {
	const items = planItems( plan );
	const count = ( status ) =>
		items.filter( ( item ) => item.status === status ).length;
	const tokenGroups = TYPES.map( ( type ) => [
		type,
		plan.tokens.filter( ( item ) => item.type === type ),
	] ).filter( ( [ , list ] ) => list.length );
	const presetGroups = Object.entries(
		plan.presets.reduce(
			( groups, item ) => ( {
				...groups,
				[ item.block ]: [ ...( groups[ item.block ] ?? [] ), item ],
			} ),
			{}
		)
	);

	return (
		<div className="wb:flex wb:flex-col wb:gap-4">
			<p>
				{ sprintf(
					/* translators: 1: source site, 2: export date. */
					__( 'From %1$s, exported %2$s.', 'webora-blocks' ),
					plan.source.site ||
						__( 'an unknown site', 'webora-blocks' ),
					plan.source.exportedAt || '—'
				) }
			</p>
			<p>
				{ sprintf(
					/* translators: 1: new items, 2: conflicts, 3: identical items, 4: invalid items. */
					__(
						'%1$d new, %2$d conflicts, %3$d identical, %4$d invalid.',
						'webora-blocks'
					),
					count( 'new' ),
					count( 'conflict' ),
					count( 'identical' ),
					count( 'invalid' )
				) }
			</p>
			{ plan.warnings.map( ( warning ) => (
				<Notice
					key={ warning }
					status="warning"
					isDismissible={ false }
				>
					{ warning }
				</Notice>
			) ) }
			{ Object.entries( plan.limits ).map( ( [ key, message ] ) => (
				<Notice key={ key } status="error" isDismissible={ false }>
					{ message }
				</Notice>
			) ) }
			{ tokenGroups.length > 0 && (
				<section className="wb:flex wb:flex-col wb:gap-2">
					<h3>{ __( 'Design tokens', 'webora-blocks' ) }</h3>
					{ tokenGroups.map( ( [ type, list ] ) => (
						<div
							key={ type }
							className="wb:flex wb:flex-col wb:gap-2"
						>
							<h4>{ TYPE_TITLES[ type ] }</h4>
							<ul className="wb:flex wb:flex-col wb:gap-2">
								{ list.map( ( item ) => (
									<PlanRow
										key={ item.key }
										item={ item }
										decide={ decide }
										preview={
											item.incoming && (
												<TokenPreview
													type={ type }
													token={ item.incoming }
												/>
											)
										}
										value={
											item.incoming &&
											tokenValue( type, item.incoming )
										}
										current={
											item.current &&
											tokenValue( type, item.current )
										}
									/>
								) ) }
							</ul>
						</div>
					) ) }
				</section>
			) }
			{ presetGroups.length > 0 && (
				<section className="wb:flex wb:flex-col wb:gap-2">
					<h3>{ __( 'Style presets', 'webora-blocks' ) }</h3>
					{ presetGroups.map( ( [ block, list ] ) => (
						<div
							key={ block }
							className="wb:flex wb:flex-col wb:gap-2"
						>
							<h4>{ blocks[ block ] ?? block }</h4>
							<ul className="wb:flex wb:flex-col wb:gap-2">
								{ list.map( ( item ) => (
									<PlanRow
										key={ item.key }
										item={ item }
										decide={ decide }
										value={
											item.incoming &&
											properties( item.incoming.style )
										}
										current={
											item.current &&
											`${ item.current.name } · ${ properties(
												item.current.style
											) }`
										}
									/>
								) ) }
							</ul>
						</div>
					) ) }
				</section>
			) }
			{ ( plan.breakpoints ?? [] ).length > 0 && (
				<section className="wb:flex wb:flex-col wb:gap-2">
					<h3>{ __( 'Breakpoints', 'webora-blocks' ) }</h3>
					<ul className="wb:flex wb:flex-col wb:gap-2">
						{ plan.breakpoints.map( ( item ) => (
							<PlanRow
								key={ item.key }
								item={ item }
								decide={ decide }
								value={
									item.incoming &&
									breakpointsValue( item.incoming )
								}
								current={
									item.current &&
									breakpointsValue( item.current )
								}
							/>
						) ) }
					</ul>
				</section>
			) }
			{ ( plan.icons ?? [] ).length > 0 && (
				<section className="wb:flex wb:flex-col wb:gap-2">
					<h3>{ __( 'Custom icons', 'webora-blocks' ) }</h3>
					<ul className="wb:flex wb:flex-col wb:gap-2">
						{ plan.icons.map( ( item ) => (
							<PlanRow
								key={ item.key }
								item={ item }
								decide={ decide }
								preview={
									item.incoming && (
										<IconThumbnail icon={ item.incoming } />
									)
								}
								current={ item.current?.label }
								currentPreview={
									item.current && (
										<IconThumbnail icon={ item.current } />
									)
								}
							/>
						) ) }
					</ul>
				</section>
			) }
		</div>
	);
}

function ImportPanel( { blocks } ) {
	const [ data, setData ] = useState( null );
	const [ decisions, setDecisions ] = useState( {} );
	const [ plan, setPlan ] = useState( null );
	const [ notice, setNotice ] = useState( null );
	const [ busy, setBusy ] = useState( false );
	// Changing the key empties the file input after an import.
	const [ inputKey, setInputKey ] = useState( 0 );
	const inputId = useInstanceId( ImportPanel, 'webora-blocks-design-file' );

	const fail = ( error, actions = [] ) =>
		setNotice( { status: 'error', message: messageOf( error ), actions } );

	const preview = async ( nextData, nextDecisions ) => {
		setBusy( true );
		try {
			setPlan( await previewImport( nextData, nextDecisions ) );
			setNotice( null );
		} catch ( error ) {
			setPlan( null );
			fail( error );
		} finally {
			setBusy( false );
		}
	};

	const choose = async ( event ) => {
		const [ file ] = event.target.files ?? [];
		if ( ! file ) {
			return;
		}
		let next;
		try {
			next = await transfer.readDesignFile( file );
		} catch ( error ) {
			setData( null );
			setPlan( null );
			fail( error );
			return;
		}
		setData( next );
		setDecisions( {} );
		await preview( next, {} );
	};

	const decide = ( changes ) => {
		const next = { ...decisions, ...changes };
		setDecisions( next );
		preview( data, next );
	};

	const run = async () => {
		setBusy( true );
		try {
			const result = await runImport( data, decisions, plan.base );
			setNotice( {
				status: 'success',
				message: sprintf(
					/* translators: 1: number of added items, 2: number of replaced items. */
					__(
						'Imported: %1$d added, %2$d replaced.',
						'webora-blocks'
					),
					result.summary.add,
					result.summary.replace
				),
				actions: [
					{
						label: __( 'Design System', 'webora-blocks' ),
						url: 'admin.php?page=webora-blocks',
					},
					{
						label: __( 'Style Presets', 'webora-blocks' ),
						url: 'admin.php?page=webora-blocks-presets',
					},
				],
			} );
			setData( null );
			setPlan( null );
			setDecisions( {} );
			setInputKey( ( key ) => key + 1 );
		} catch ( error ) {
			fail(
				error,
				error?.code === 'webora_import_stale'
					? [
							{
								label: __( 'Preview again', 'webora-blocks' ),
								onClick: () => preview( data, decisions ),
							},
						]
					: []
			);
		} finally {
			setBusy( false );
		}
	};

	const conflicts = plan
		? planItems( plan ).filter( ( item ) => item.status === 'conflict' )
		: [];
	const setAll = ( decision ) =>
		decide(
			Object.fromEntries(
				conflicts.map( ( item ) => [ item.key, decision ] )
			)
		);
	const changes = plan ? plan.summary.add + plan.summary.replace : 0;
	const overLimit = plan && Object.keys( plan.limits ).length > 0;

	return (
		<section className="wb:flex wb:flex-col wb:gap-3">
			<h2>{ __( 'Import', 'webora-blocks' ) }</h2>
			<p>
				{ __(
					'New items are added. For ones that already exist you choose to keep or replace them. Nothing is deleted.',
					'webora-blocks'
				) }
			</p>
			<div className="wb:flex wb:flex-col wb:gap-1">
				<label htmlFor={ inputId }>
					{ __( 'Design file', 'webora-blocks' ) }
				</label>
				<input
					id={ inputId }
					key={ inputKey }
					type="file"
					accept=".json,application/json"
					disabled={ busy }
					onChange={ choose }
				/>
			</div>
			{ notice && (
				<Notice
					status={ notice.status }
					actions={ notice.actions }
					onRemove={ () => setNotice( null ) }
				>
					{ notice.message }
				</Notice>
			) }
			{ plan && (
				<PreviewPlan
					plan={ plan }
					blocks={ blocks }
					decide={ decide }
				/>
			) }
			{ plan && (
				<div className="wb:sticky wb:bottom-0 wb:flex wb:flex-wrap wb:items-center wb:gap-2 wb:border-t wb:border-gray-200 wb:bg-white wb:py-3">
					{ conflicts.length > 0 && (
						<Button
							variant="secondary"
							disabled={ busy }
							onClick={ () => setAll( 'replace' ) }
						>
							{ __( 'Replace all conflicts', 'webora-blocks' ) }
						</Button>
					) }
					{ conflicts.length > 0 && (
						<Button
							variant="secondary"
							disabled={ busy }
							onClick={ () => setAll( 'keep' ) }
						>
							{ __( 'Keep all', 'webora-blocks' ) }
						</Button>
					) }
					<Button
						variant="primary"
						isBusy={ busy }
						disabled={ busy || changes === 0 || overLimit }
						onClick={ run }
					>
						{ __( 'Import', 'webora-blocks' ) }
					</Button>
					<span>
						{ sprintf(
							/* translators: 1: number of items to add, 2: number of items to replace. */
							__( 'Add %1$d, replace %2$d', 'webora-blocks' ),
							plan.summary.add,
							plan.summary.replace
						) }
					</span>
				</div>
			) }
		</section>
	);
}

export function TransferApp( { counts, host, blocks } ) {
	return (
		<div className="wb:flex wb:max-w-5xl wb:flex-col wb:gap-6">
			<h1>{ __( 'Import & Export', 'webora-blocks' ) }</h1>
			<ExportPanel counts={ counts } host={ host } />
			<ImportPanel blocks={ blocks } />
		</div>
	);
}
