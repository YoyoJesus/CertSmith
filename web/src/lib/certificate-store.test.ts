import { describe, expect, it } from 'vitest';
import { CERTIFICATE_STORAGE_KEY, loadCertificateData, saveCertificateData } from './certificate-store';
import { defaultCertificateData } from './types';

function memoryStorage(initial: Record<string, string> = {}) {
	const values = new Map(Object.entries(initial));
	return {
		getItem: (key: string) => values.get(key) ?? null,
		setItem: (key: string, value: string) => void values.set(key, value),
	};
}

describe('certificate storage', () => {
	it('round-trips saved data', () => {
		const storage = memoryStorage();
		const data = { ...defaultCertificateData(), recipient: 'Alex Example', paper: 'a4' as const };
		saveCertificateData(storage, data);
		expect(loadCertificateData(storage)).toEqual(data);
	});

	it('falls back to defaults for corrupt JSON or blocked storage', () => {
		expect(loadCertificateData(memoryStorage({ [CERTIFICATE_STORAGE_KEY]: '{oops' }))).toEqual(
			defaultCertificateData(),
		);
		const blocked = {
			getItem: () => {
				throw new Error('blocked');
			},
			setItem: () => {
				throw new Error('blocked');
			},
		};
		expect(loadCertificateData(blocked)).toEqual(defaultCertificateData());
		expect(() => saveCertificateData(blocked, defaultCertificateData())).not.toThrow();
	});
});
