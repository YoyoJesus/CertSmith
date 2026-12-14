import { expect, it } from 'vitest';
import { fileStem } from './filename';

it('makes a lowercase, hyphenated stem without accents or path characters', () => {
	expect(fileStem('Zoë Ångström', 'certificate')).toBe('zoe-angstrom');
	expect(fileStem('../../etc/passwd', 'certificate')).toBe('etc-passwd');
	expect(fileStem('Fall Hackathon 2026!', 'certificates')).toBe('fall-hackathon-2026');
});

it('falls back when nothing usable is left, and caps the length', () => {
	expect(fileStem('', 'certificate')).toBe('certificate');
	expect(fileStem('工程师', 'certificate')).toBe('certificate');
	expect(fileStem('a'.repeat(100), 'x')).toHaveLength(60);
});
