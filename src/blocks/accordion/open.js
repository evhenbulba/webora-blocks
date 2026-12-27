/**
 * Open items that must close when only one item may be open: all open items
 * after the first one.
 *
 * @param {Object[]} items Item blocks of the accordion.
 * @return {string[]} Client IDs to close.
 */
export function extraOpenItems( items ) {
	return items
		.filter( ( item ) => item.attributes.open )
		.slice( 1 )
		.map( ( item ) => item.clientId );
}

/**
 * Items of the accordion other than the given one.
 *
 * @param {string[]} order    Client IDs of the accordion's items.
 * @param {string}   clientId Item to leave out.
 * @return {string[]} Client IDs.
 */
export function otherItems( order, clientId ) {
	return order.filter( ( id ) => id !== clientId );
}
