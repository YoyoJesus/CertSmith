import { describe, expect, it } from 'vitest';
import { MAX_LOGO_BYTES, readLogo } from './logo';

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);

describe('readLogo', () => {
	it('accepts PNG and JPEG by signature and serves them at a fixed path', () => {
		expect(readLogo(png)).toMatchObject({ kind: 'png', path: '/logo.png' });
		expect(readLogo(jpeg)).toMatchObject({ kind: 'jpg', path: '/logo.jpg' });
	});

	it('rejects other formats, empty files, and files over the size limit', () => {
		expect(readLogo(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toHaveProperty('error');
		expect(readLogo(new Uint8Array())).toHaveProperty('error');
		const big = new Uint8Array(MAX_LOGO_BYTES + 1);
		big.set(png);
		expect(readLogo(big)).toEqual({ error: 'The logo must be 2 MB or smaller.' });
	});
});
