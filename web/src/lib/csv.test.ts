import { describe, it, expect } from 'vitest';
import {
	MAX_CSV_ROWS,
	CsvError,
	buildRecords,
	canDownloadBulk,
	decodeCsv,
	guessMapping,
	parseCsv,
	type CsvTable,
} from './csv';
import { MAX_FIELD_LENGTH, type CertificateFields } from './types';

const defaults: CertificateFields = {
	recipient: '',
	award: 'Certificate of Participation',
	event: 'Fall Hackathon',
	date: 'November 8, 2026',
	org: 'Example Club',
};

function expectCsvError(text: string, message: RegExp) {
	expect(() => parseCsv(text)).toThrow(CsvError);
	expect(() => parseCsv(text)).toThrow(message);
}

describe('decodeCsv', () => {
	const csv = 'Name,Award\nJosé Example,First\n';

	it('preserves accents in UTF-8 with and without a byte order mark', () => {
		for (const prefix of ['', '\ufeff']) {
			const bytes = new TextEncoder().encode(prefix + csv);
			expect(decodeCsv(bytes.buffer)).toBe(csv);
		}
	});

	it('rejects Windows-1252 and UTF-16 instead of importing damaged names', () => {
		for (const bytes of [
			Buffer.from(csv, 'latin1'),
			Buffer.from('\ufeff' + csv, 'utf16le'),
			Buffer.from('Name,Award\nAlex,First\n', 'utf16le'),
		]) {
			const buffer = Uint8Array.from(bytes).buffer;
			expect(() => decodeCsv(buffer)).toThrow(CsvError);
			expect(() => decodeCsv(buffer)).toThrow(/CSV UTF-8/);
		}
	});
});

describe('parseCsv', () => {
	it('reads headers and rows', () => {
		const table = parseCsv('Name,Award\nAlex Example,First place\nSam Sample,Second place\n');
		expect(table.headers).toEqual(['Name', 'Award']);
		expect(table.rows).toEqual([
			['Alex Example', 'First place'],
			['Sam Sample', 'Second place'],
		]);
	});

	it('handles quotes, escaped quotes, delimiters and newlines inside quotes', () => {
		const table = parseCsv('Name,Note\r\n"Example, Alex","Said ""hi""\r\nthen left"\r\n');
		expect(table.rows).toEqual([['Example, Alex', 'Said "hi"\r\nthen left']]);
	});

	it('accepts CR-only line endings', () => {
		expect(parseCsv('Name\rAlex\rSam').rows).toEqual([['Alex'], ['Sam']]);
	});

	it('strips a UTF-8 BOM and trims header names', () => {
		expect(parseCsv('﻿ Name , Event \nAlex,Demo Day').headers).toEqual(['Name', 'Event']);
	});

	it('detects semicolon and tab delimiters', () => {
		expect(parseCsv('Name;Award\nAlex;Prize, gold').rows).toEqual([['Alex', 'Prize, gold']]);
		expect(parseCsv('Name\tAward\nAlex\tPrize').rows).toEqual([['Alex', 'Prize']]);
	});

	it('skips blank lines but keeps spreadsheet row numbers', () => {
		const table = parseCsv('Name,Award\n\nAlex,Gold\n,\nSam,Silver\n\n');
		expect(table.rows).toEqual([
			['Alex', 'Gold'],
			['Sam', 'Silver'],
		]);
		expect(table.rowNumbers).toEqual([3, 5]);
	});

	it('pads short rows and keeps non-empty extra cells', () => {
		const table = parseCsv('Name,Award\nAlex\nSam,Gold,extra\nKai,Bronze,,');
		expect(table.rows).toEqual([
			['Alex', ''],
			['Sam', 'Gold', 'extra'],
			['Kai', 'Bronze'],
		]);
	});

	it('rejects an empty file', () => {
		expectCsvError('', /empty/);
		expectCsvError('﻿ \n\n', /empty/);
	});

	it('rejects an unterminated quote and names the line', () => {
		expectCsvError('Name,Award\nAlex,Gold\n"Sam,Silver\n', /line 3/);
	});

	it('rejects duplicate and blank header names', () => {
		expectCsvError('Name,Award,Name\nA,B,C', /"Name" appears more than once/);
		expectCsvError('Name,,Award\nA,B,C', /Column 2 has no name/);
	});

	it('ignores trailing blank header cells', () => {
		expect(parseCsv('Name,Award,,\nAlex,Gold,,').headers).toEqual(['Name', 'Award']);
	});

	it(`allows ${MAX_CSV_ROWS} rows and rejects one more`, () => {
		const rows = (count: number) => ['Name', ...Array.from({ length: count }, (_, i) => `Person ${i}`)].join('\n');
		expect(parseCsv(rows(MAX_CSV_ROWS)).rows).toHaveLength(MAX_CSV_ROWS);
		expectCsvError(rows(MAX_CSV_ROWS + 1), /more than 500 rows/);
	});
});

describe('guessMapping', () => {
	it('matches common header names regardless of case and punctuation', () => {
		expect(guessMapping(['Full Name', 'AWARD', 'Event', 'date', 'Club'])).toEqual({
			recipient: 'Full Name',
			award: 'AWARD',
			event: 'Event',
			date: 'date',
			org: 'Club',
		});
	});

	it.each(['Award Type', 'Certificate type', 'Type', 'Category', 'Division', 'Recognition', 'Prize'])(
		'maps "%s" to the award',
		(header) => {
			expect(guessMapping(['Name', header])).toEqual({ recipient: 'Name', award: header });
		},
	);

	it('does not treat a ticket type or event category as the award', () => {
		expect(guessMapping(['Name', 'Ticket Type', 'Event category'])).toEqual({
			recipient: 'Name',
			event: 'Event category',
		});
	});

	it('does not give "Event name" or "Event date" to the recipient', () => {
		expect(guessMapping(['Attendee', 'Event name', 'Event date', 'Email'])).toEqual({
			recipient: 'Attendee',
			event: 'Event name',
			date: 'Event date',
		});
	});

	it('uses each header at most once and leaves unknown fields unmapped', () => {
		const mapping = guessMapping(['Participant', 'Prize']);
		expect(mapping).toEqual({ recipient: 'Participant', award: 'Prize' });
		expect(guessMapping(['Email', 'Timestamp'])).toEqual({});
	});
});

describe('buildRecords', () => {
	const table: CsvTable = parseCsv('Name,Prize,Event\nAlex Example,Gold,Demo Day\nSam Sample,,Demo Day\n');

	it('builds one record per row with form defaults for unmapped fields', () => {
		const result = buildRecords(table, { recipient: 'Name', event: 'Event' }, defaults);
		expect(result.errors).toEqual([]);
		expect(result.warnings).toEqual([]);
		expect(result.records).toEqual([
			{ ...defaults, recipient: 'Alex Example', event: 'Demo Day' },
			{ ...defaults, recipient: 'Sam Sample', event: 'Demo Day' },
		]);
	});

	it('falls back to the form value for blank cells and warns with row numbers', () => {
		const result = buildRecords(table, { recipient: 'Name', award: 'Prize' }, defaults);
		expect(result.errors).toEqual([]);
		expect(result.records[1].award).toBe(defaults.award);
		expect(result.warnings).toEqual(['Row 3 has no value in column "Prize", so the form value is used.']);
	});

	it('requires a recipient column', () => {
		expect(buildRecords(table, { award: 'Prize' }, defaults).errors).toEqual([
			'Choose the column that holds recipient names.',
		]);
	});

	it('reports a mapped column that is missing or entirely blank', () => {
		const blank = parseCsv('Name,Date\nAlex,\nSam,');
		expect(buildRecords(blank, { recipient: 'Name', org: 'Club' }, defaults).errors[0]).toMatch(
			/"Club" is not in this file/,
		);
		expect(buildRecords(blank, { recipient: 'Name', date: 'Date' }, defaults).errors[0]).toMatch(/"Date" is empty/);
	});

	it('reports no data rows', () => {
		expect(buildRecords(parseCsv('Name\n'), { recipient: 'Name' }, defaults).errors).toContain(
			'The file has no rows below the header.',
		);
	});

	it('lists blank recipient rows and abbreviates long lists', () => {
		const names = Array.from({ length: 16 }, (_, i) => (i % 4 === 0 ? `Person ${i}` : ''));
		const blankTable: CsvTable = { headers: ['Name'], rows: names.map((n) => [n]) };
		const [error] = buildRecords(blankTable, { recipient: 'Name' }, defaults).errors;
		expect(error).toBe('Rows 3, 4, 5, 7, 8, 9, 11, 12, 13, 15 and 2 more have no recipient name in column "Name".');

		const two = parseCsv('Name,Award\nAlex,A\n ,B\nSam,C\n,D');
		expect(buildRecords(two, { recipient: 'Name' }, defaults).errors).toEqual([
			'Rows 3 and 5 have no recipient name in column "Name".',
		]);
	});

	it('collapses newlines, truncates long values and warns about extra cells', () => {
		const long = 'x'.repeat(MAX_FIELD_LENGTH + 5);
		const messy = parseCsv(`Name,Award\n"Alex\nExample",${long}\nSam,Gold,extra`);
		const result = buildRecords(messy, { recipient: 'Name', award: 'Award' }, defaults);
		expect(result.errors).toEqual([]);
		expect(result.records[0].recipient).toBe('Alex Example');
		expect(result.records[0].award).toHaveLength(MAX_FIELD_LENGTH);
		expect(result.warnings).toHaveLength(2);
		expect(result.warnings[0]).toMatch(/^Row 2 has a value in column "Award" longer than/);
		expect(result.warnings[1]).toMatch(/^Row 3 has more cells than the header row/);
	});

	it('keeps formula-like text as plain data', () => {
		const result = buildRecords(parseCsv('Name\n=1+1\n@Sam'), { recipient: 'Name' }, defaults);
		expect(result.records.map((r) => r.recipient)).toEqual(['=1+1', '@Sam']);
	});
});

describe('bulk downloads', () => {
	function recipients(csv: string) {
		const table = parseCsv(csv);
		return buildRecords(table, guessMapping(table.headers), defaults);
	}

	it('blocks missing data and rows without a recipient', () => {
		expect(canDownloadBulk(null)).toBe(false);
		expect(canDownloadBulk(recipients('Name,Award\nAlex,First\n,Second'))).toBe(false);
	});

	it('allows all valid records, including those beyond the preview', () => {
		const bulk = recipients('Name\nAlex\nBailey\nCharlie\nDana');
		expect(canDownloadBulk(bulk)).toBe(true);
		expect(bulk.records).toHaveLength(4);
	});
});
