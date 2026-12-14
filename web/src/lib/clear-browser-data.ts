import { CERTIFICATE_STORAGE_KEY } from './certificate-store';
import { FOOTER_STORAGE_KEY } from './footer-store';
import { STAR_PROMPT_STORAGE_KEY } from './star-prompt';

export const OWNED_LOCAL_STORAGE_KEYS = [CERTIFICATE_STORAGE_KEY, FOOTER_STORAGE_KEY, STAR_PROMPT_STORAGE_KEY] as const;

export interface StorageRemovalResult {
	removed: string[];
	failed: string[];
}

/** Removes only CertSmith-owned keys and verifies each removal. */
export function removeOwnedStorageKeys(
	storage: Pick<Storage, 'getItem' | 'removeItem'>,
	keys: readonly string[],
): StorageRemovalResult {
	const removed: string[] = [];
	const failed: string[] = [];
	for (const key of keys) {
		try {
			storage.removeItem(key);
			if (storage.getItem(key) !== null) failed.push(key);
			else removed.push(key);
		} catch {
			failed.push(key);
		}
	}
	return { removed, failed };
}
