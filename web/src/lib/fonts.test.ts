import { _resolveAssets } from '@myriaddreamin/typst.ts/dist/esm/options.init.mjs';
import { expect, it } from 'vitest';
import { FONT_OPTIONS, fontAssets } from './fonts';

it('hosts every font the compiler loads', () => {
	const hosted = Object.keys(import.meta.glob('/static/fonts/*.{otf,ttf}')).map((path) => path.replace('/static', ''));
	const loaded = [..._resolveAssets(fontAssets), ...FONT_OPTIONS.flatMap((option) => option.files)];
	expect(loaded.sort()).toEqual(hosted.sort());
});
