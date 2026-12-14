/** Turns user text into a safe, readable file name stem, or the fallback when nothing usable is left. */
export function fileStem(value: string, fallback: string): string {
	const stem = value
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 60)
		.replace(/-+$/, '');
	return stem || fallback;
}
