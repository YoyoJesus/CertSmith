// Set once the star prompt has been shown, so it appears at most once per browser.
export const STAR_PROMPT_STORAGE_KEY = 'starPromptShown';
export const STAR_PROMPT_REPO_URL = 'https://github.com/YoyoJesus/CertSmith';

export function hasSeenStarPrompt(storage: Pick<Storage, 'getItem'> | undefined): boolean {
	try {
		return storage?.getItem(STAR_PROMPT_STORAGE_KEY) === 'true';
	} catch {
		return false;
	}
}

export function markStarPromptSeen(storage: Pick<Storage, 'setItem'> | undefined): void {
	try {
		storage?.setItem(STAR_PROMPT_STORAGE_KEY, 'true');
	} catch {
		// Storage may be blocked; the prompt then only stays hidden for this page load.
	}
}
