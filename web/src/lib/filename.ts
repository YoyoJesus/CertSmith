const latinLetters: Record<string, string> = {
	ł: 'l',
	ø: 'o',
	đ: 'd',
	ß: 'ss',
	æ: 'ae',
	œ: 'oe',
	þ: 'th',
	ð: 'd',
};

/** Turns user text into a safe, readable file name stem, or the fallback when nothing usable is left. */
export function fileStem(value: string, fallback: string): string {
	const stem = value
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[łøđßæœþð]/g, (letter) => latinLetters[letter])
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 60)
		.replace(/-+$/, '');
	return stem || fallback;
}
