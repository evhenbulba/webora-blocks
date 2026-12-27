/**
 * Internal dependencies
 */
import metadata from './block.json';
import Edit from './edit';
import save from './save';
import { transforms } from './transforms';

export default { metadata, settings: { edit: Edit, save, transforms } };
