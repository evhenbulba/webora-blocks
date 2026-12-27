/**
 * Internal dependencies
 */
import {
	MAX_BYTES,
	downloadJson,
	exportFileName,
	readDesignFile,
} from '../../../src/admin/transfer';

const file = ( text, name = 'design.json' ) =>
	new File( [ text ], name, { type: 'application/json' } );

describe( 'design transfer helpers', () => {
	it( 'names export files after the host and date', () => {
		expect( exportFileName( 'example.com', '2026-10-25T12:00:00Z' ) ).toBe(
			'webora-design-example.com-2026-10-25.json'
		);
		expect( exportFileName( 'my site:8080', '2026-01-02T00:00:00Z' ) ).toBe(
			'webora-design-my-site-8080-2026-01-02.json'
		);
	} );

	it( 'reads a JSON object from a file', async () => {
		await expect(
			readDesignFile( file( '{"format":"x"}' ) )
		).resolves.toEqual( {
			format: 'x',
		} );
	} );

	it( 'rejects files that are not a JSON object or too large', async () => {
		await expect( readDesignFile( file( 'nope' ) ) ).rejects.toThrow(
			'The file is not valid JSON.'
		);
		await expect( readDesignFile( file( '[1]' ) ) ).rejects.toThrow(
			'This is not a Webora Blocks design file.'
		);
		await expect(
			readDesignFile( file( 'a'.repeat( MAX_BYTES + 1 ) ) )
		).rejects.toThrow( 'The file is larger than 5 MB.' );
	} );

	it( 'downloads JSON through a temporary link', () => {
		URL.createObjectURL = jest.fn( () => 'blob:design' );
		URL.revokeObjectURL = jest.fn();
		const click = jest
			.spyOn( window.HTMLAnchorElement.prototype, 'click' )
			.mockImplementation( function () {
				expect( this.download ).toBe( 'design.json' );
				expect( this.href ).toBe( 'blob:design' );
			} );
		downloadJson( { a: 1 }, 'design.json' );
		expect( click ).toHaveBeenCalled();
		expect( URL.revokeObjectURL ).toHaveBeenCalledWith( 'blob:design' );
		click.mockRestore();
	} );
} );
