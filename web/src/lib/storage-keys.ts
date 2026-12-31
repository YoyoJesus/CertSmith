import { CERTIFICATE_STORAGE_KEY } from './certificate-store';
import { FOOTER_STORAGE_KEY } from './footer-store';

// Set once the star prompt has been shown, so it appears at most once per browser.
export const STAR_PROMPT_STORAGE_KEY = 'starPromptShown';

/** Everything "Delete saved data" removes. */
export const OWNED_LOCAL_STORAGE_KEYS = [CERTIFICATE_STORAGE_KEY, FOOTER_STORAGE_KEY, STAR_PROMPT_STORAGE_KEY] as const;
