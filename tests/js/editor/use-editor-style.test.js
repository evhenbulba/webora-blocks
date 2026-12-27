/**
 * External dependencies
 */
import { render } from '@testing-library/react';

/**
 * Internal dependencies
 */
import { useEditorStyle } from '../../../src/editor/use-editor-style';

function Probe( { css } ) {
	const ref = useEditorStyle( css );
	return <div ref={ ref } />;
}

const styles = () =>
	[ ...document.head.querySelectorAll( 'style[data-webora-blocks]' ) ].map(
		( style ) => style.textContent
	);

describe( 'useEditorStyle', () => {
	it( 'adds, updates and removes a style in the document head', () => {
		const { rerender, unmount } = render( <Probe css="a{color:red;}" /> );
		expect( styles() ).toEqual( [ 'a{color:red;}' ] );
		rerender( <Probe css="a{color:blue;}" /> );
		expect( styles() ).toEqual( [ 'a{color:blue;}' ] );
		unmount();
		expect( styles() ).toEqual( [] );
	} );

	it( 'adds nothing for empty CSS', () => {
		const { unmount } = render( <Probe css="" /> );
		expect( styles() ).toEqual( [] );
		unmount();
	} );
} );
