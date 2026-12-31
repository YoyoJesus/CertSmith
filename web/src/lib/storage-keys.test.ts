import { expect, it } from 'vitest';
import { OWNED_LOCAL_STORAGE_KEYS } from './storage-keys';

it('keeps the names that existing browsers already have saved', () => {
	expect(OWNED_LOCAL_STORAGE_KEYS).toEqual(['certificateData', 'footerCollapsed', 'starPromptShown']);
});
