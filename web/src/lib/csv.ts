import {
	MAX_FIELD_LENGTH,
	certificateFieldKeys,
	certificateFieldLabels,
	type CertificateFieldKey,
	type CertificateFields,
} from './types';

export const MAX_CSV_BYTES = 1024 * 1024;
export const MAX_CSV_ROWS = 500;

export interface CsvTable {
	headers: string[];
	/** Data rows, excluding the header row. A row longer than `headers` keeps its extra non-empty cells. */
	rows: string[][];
	/** Spreadsheet row number of each data row (header is row 1), counting skipped blank lines. */
	rowNumbers?: number[];
}

export class CsvError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'CsvError';
	}
}

export function decodeCsv(bytes: ArrayBuffer): string {
	const message = 'Save the file as CSV UTF-8 and try again.';
	let text: string;
	try {
		text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
	} catch {
		throw new CsvError(message);
	}
	// UTF-16 without a BOM can look like valid UTF-8 with NULs between letters.
	if (text.includes('\0')) throw new CsvError(message);
	return text;
}

function detectDelimiter(text: string): string {
	const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 };
	let inQuotes = false;
	for (const char of text) {
		if (char === '"') inQuotes = !inQuotes;
		else if (!inQuotes && (char === '\n' || char === '\r')) break;
		else if (!inQuotes && char in counts) counts[char]++;
	}
	if (counts[','] > 0) return ',';
	if (counts[';'] > 0 && counts[';'] >= counts['\t']) return ';';
	if (counts['\t'] > 0) return '\t';
	return ',';
}

export function parseCsv(text: string): CsvTable {
	if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
	if (text.trim() === '')
		throw new CsvError('The file is empty. Choose a CSV file with a header row and at least one row of names.');

	const delimiter = detectDelimiter(text);
	let headers: string[] | null = null;
	const rows: string[][] = [];
	const rowNumbers: number[] = [];
	let recordCount = 0;

	let row: string[] = [];
	let field = '';
	let fieldQuoted = false;
	let inQuotes = false;
	let line = 1;
	let quoteLine = 1;

	const endRow = () => {
		row.push(field);
		field = '';
		fieldQuoted = false;
		recordCount++;
		const cells = row;
		row = [];
		if (cells.every((cell) => cell.trim() === '')) return;
		if (headers === null) {
			headers = readHeaders(cells);
			return;
		}
		if (rows.length >= MAX_CSV_ROWS) {
			throw new CsvError(
				`The file has more than ${MAX_CSV_ROWS} rows. Split it into files of ${MAX_CSV_ROWS} rows or fewer.`,
			);
		}
		rows.push(fitRow(cells, headers.length));
		rowNumbers.push(recordCount);
	};

	for (let i = 0; i < text.length; i++) {
		const char = text[i];
		if (inQuotes) {
			if (char === '"') {
				if (text[i + 1] === '"') {
					field += '"';
					i++;
				} else {
					inQuotes = false;
				}
			} else {
				if (char === '\n' || (char === '\r' && text[i + 1] !== '\n')) line++;
				field += char;
			}
		} else if (char === '"' && field === '' && !fieldQuoted) {
			inQuotes = true;
			fieldQuoted = true;
			quoteLine = line;
		} else if (char === delimiter) {
			row.push(field);
			field = '';
			fieldQuoted = false;
		} else if (char === '\r' || char === '\n') {
			if (char === '\r' && text[i + 1] === '\n') i++;
			endRow();
			line++;
		} else {
			field += char;
		}
	}

	if (inQuotes) {
		throw new CsvError(
			`A quoted value that starts on line ${quoteLine} is never closed. Check that line for a missing closing quote (").`,
		);
	}
	if (field !== '' || fieldQuoted || row.length > 0) endRow();

	if (headers === null) throw new CsvError('The file has no header row.');
	return { headers, rows, rowNumbers };
}

function readHeaders(cells: string[]): string[] {
	const headers = cells.map((cell) => cell.trim());
	while (headers.length > 0 && headers[headers.length - 1] === '') headers.pop();
	const seen = new Set<string>();
	headers.forEach((header, index) => {
		if (header === '') {
			throw new CsvError(`Column ${index + 1} has no name in the header row. Give every column a name.`);
		}
		if (seen.has(header)) {
			throw new CsvError(`The column name "${header}" appears more than once. Rename one so each column is unique.`);
		}
		seen.add(header);
	});
	return headers;
}

function fitRow(cells: string[], width: number): string[] {
	const fitted = [...cells];
	while (fitted.length > width && fitted[fitted.length - 1].trim() === '') fitted.pop();
	while (fitted.length < width) fitted.push('');
	return fitted;
}

export type ColumnMapping = Partial<Record<CertificateFieldKey, string>>;

const aliases: Record<CertificateFieldKey, string[]> = {
	recipient: ['name', 'fullname', 'recipient', 'attendee', 'participant', 'student', 'member'],
	award: ['award', 'title', 'place', 'prize', 'certificate', 'recognition', 'achievement'],
	event: ['event'],
	date: ['date'],
	org: ['organization', 'organisation', 'org', 'club', 'issuer'],
};

// Too generic to match inside a longer header ("Ticket type" is not an award), so these match the whole header only.
const exactAliases: Partial<Record<CertificateFieldKey, string[]>> = {
	award: ['type', 'category', 'division', 'rank', 'result', 'honor', 'honour'],
};

/** Substring matching runs in this order so "Event date" maps to date and "Event name" to event, not recipient. */
const looseOrder: CertificateFieldKey[] = ['date', 'org', 'event', 'award', 'recipient'];

function normalize(header: string): string {
	return header.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

export function guessMapping(headers: string[]): ColumnMapping {
	const mapping: ColumnMapping = {};
	const used = new Set<string>();
	const assign = (key: CertificateFieldKey, match: (normalized: string, alias: string) => boolean) => {
		if (mapping[key]) return;
		for (const alias of aliases[key]) {
			const header = headers.find((h) => !used.has(h) && match(normalize(h), alias));
			if (header !== undefined) {
				mapping[key] = header;
				used.add(header);
				return;
			}
		}
	};
	for (const key of certificateFieldKeys) {
		assign(key, (normalized, alias) => normalized === alias || normalized === `${alias}name`);
		for (const alias of exactAliases[key] ?? []) {
			if (mapping[key]) break;
			const header = headers.find((h) => !used.has(h) && normalize(h) === alias);
			if (header !== undefined) {
				mapping[key] = header;
				used.add(header);
			}
		}
	}
	for (const key of looseOrder) {
		assign(key, (normalized, alias) => normalized.includes(alias));
	}
	return mapping;
}

export interface BulkResult {
	records: CertificateFields[];
	errors: string[];
	warnings: string[];
}

export function canDownloadBulk(bulk: BulkResult | null): boolean {
	return bulk !== null && bulk.records.length > 0 && bulk.errors.length === 0;
}

const LISTED_ROWS = 10;

/** "Row 4 has", "Rows 4 and 9 have", "Rows 4, 9, 12 and 3 more have". */
function describeRows(rows: number[]): string {
	if (rows.length === 1) return `Row ${rows[0]} has`;
	const listed = rows.slice(0, LISTED_ROWS);
	const rest = rows.length - listed.length;
	if (rest > 0) return `Rows ${listed.join(', ')} and ${rest} more have`;
	return `Rows ${listed.slice(0, -1).join(', ')} and ${listed[listed.length - 1]} have`;
}

function cleanCell(value: string): string {
	return value.replace(/\s*[\r\n]+\s*/g, ' ').trim();
}

export function buildRecords(table: CsvTable, mapping: ColumnMapping, defaults: CertificateFields): BulkResult {
	const errors: string[] = [];
	const warnings: string[] = [];
	const rowNumber = (index: number) => table.rowNumbers?.[index] ?? index + 2;

	if (table.rows.length === 0) errors.push('The file has no rows below the header.');
	if (!mapping.recipient) errors.push('Choose the column that holds recipient names.');

	const columns: Partial<Record<CertificateFieldKey, number>> = {};
	for (const key of certificateFieldKeys) {
		const header = mapping[key];
		if (!header) continue;
		const index = table.headers.indexOf(header);
		if (index === -1) {
			errors.push(
				`The column "${header}" is not in this file. Choose another column for ${certificateFieldLabels[key]}.`,
			);
			continue;
		}
		columns[key] = index;
	}

	const records: CertificateFields[] = table.rows.map(() => ({ ...defaults }));
	const longRows: number[] = [];
	table.rows.forEach((row, i) => {
		if (row.length > table.headers.length) longRows.push(rowNumber(i));
	});

	for (const key of certificateFieldKeys) {
		const index = columns[key];
		if (index === undefined) continue;
		const header = table.headers[index];
		const blank: number[] = [];
		const truncated: number[] = [];
		table.rows.forEach((row, i) => {
			const value = cleanCell(row[index] ?? '');
			if (value === '') {
				blank.push(rowNumber(i));
				return;
			}
			if (value.length > MAX_FIELD_LENGTH) truncated.push(rowNumber(i));
			records[i][key] = value.slice(0, MAX_FIELD_LENGTH);
		});

		if (table.rows.length > 0 && blank.length === table.rows.length) {
			errors.push(`The column "${header}" is empty. Choose another column for ${certificateFieldLabels[key]}.`);
		} else if (blank.length > 0) {
			if (key === 'recipient') {
				errors.push(`${describeRows(blank)} no recipient name in column "${header}".`);
			} else {
				warnings.push(`${describeRows(blank)} no value in column "${header}", so the form value is used.`);
			}
		}
		if (truncated.length > 0) {
			warnings.push(
				`${describeRows(truncated)} a value in column "${header}" longer than ${MAX_FIELD_LENGTH} characters, so it was shortened.`,
			);
		}
	}

	if (longRows.length > 0) {
		warnings.push(`${describeRows(longRows)} more cells than the header row. The extra cells are ignored.`);
	}

	return { records, errors, warnings };
}
