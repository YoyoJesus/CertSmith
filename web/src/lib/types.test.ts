import { describe, expect, it } from 'vitest';
import { MAX_FIELD_LENGTH, defaultCertificateData, sanitizeCertificateData } from './types';

describe('sanitizeCertificateData', () => {
	it('falls back to defaults for missing or malformed data', () => {
		expect(sanitizeCertificateData(null)).toEqual(defaultCertificateData());
		expect(sanitizeCertificateData('nope')).toEqual(defaultCertificateData());
	});

	it('keeps valid values and drops invalid ones', () => {
		const data = sanitizeCertificateData({
			recipient: 'Alex Example',
			award: 42,
			signers: [{ name: 'Sam', title: 'President' }, 'bad'],
			template: 'fancy',
			paper: 'a4',
			accent: '#A1B2C3',
		});
		expect(data.recipient).toBe('Alex Example');
		expect(data.award).toBe('');
		expect(data.signers).toEqual([
			{ name: 'Sam', title: 'President' },
			{ name: '', title: '' },
		]);
		expect(data.template).toBe('classic');
		expect(data.paper).toBe('a4');
		expect(data.accent).toBe('a1b2c3');
	});

	it('caps text length and rejects accents that are not six hex digits', () => {
		const data = sanitizeCertificateData({ event: 'x'.repeat(500), accent: 'red' });
		expect(data.event).toHaveLength(MAX_FIELD_LENGTH);
		expect(data.accent).toBe('');
	});
});
