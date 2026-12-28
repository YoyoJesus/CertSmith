import type { LoadRemoteAssetsOptions } from '@myriaddreamin/typst.ts/dist/esm/options.init.mjs';

export interface FontOption {
	family: string;
	/** Font files the compiler must fetch. Built-in Typst fonts need none. */
	files: string[];
}

// typst.ts downloads its default fonts from a CDN unless told where to find them.
export const fontAssets: LoadRemoteAssetsOptions = { assets: ['text'], assetUrlPrefix: '/fonts/' };

function webFont(slug: string): string[] {
	return ['400-normal', '400-italic', '700-normal', '700-italic'].map(
		(variant) => `/fonts/${slug}-latin-${variant}.ttf`,
	);
}

export const DEFAULT_FONT_FAMILY = 'Libertinus Serif';

export const FONT_OPTIONS: FontOption[] = [
	{ family: DEFAULT_FONT_FAMILY, files: [] },
	{ family: 'New Computer Modern', files: [] },
	{ family: 'Carlito', files: webFont('carlito') },
	{ family: 'Lato', files: webFont('lato') },
	{ family: 'Open Sans', files: webFont('open-sans') },
	{ family: 'Roboto', files: webFont('roboto') },
];

/** Returns the family only when it is on the curated list, so arbitrary text never reaches Typst. */
export function fontFamily(value: unknown, fallback = DEFAULT_FONT_FAMILY): string {
	return FONT_OPTIONS.some((option) => option.family === value) ? (value as string) : fallback;
}

/** Lists the font files needed to render the given families, without duplicates. */
export function fontFilesFor(families: string[]): string[] {
	const files = FONT_OPTIONS.filter((option) => families.includes(option.family)).flatMap((option) => option.files);
	return [...new Set(files)];
}
