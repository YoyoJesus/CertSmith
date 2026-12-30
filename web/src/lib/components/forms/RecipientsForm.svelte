<script lang="ts">
	import { tick } from 'svelte';
	import {
		MAX_CSV_BYTES,
		CsvError,
		decodeCsv,
		guessMapping,
		parseCsv,
		type BulkResult,
		type ColumnMapping,
		type CsvTable,
	} from '$lib/csv';
	import { certificateFieldKeys, certificateFieldLabels, type CertificateFieldKey } from '$lib/types';

	interface Props {
		table?: CsvTable | null;
		mapping?: ColumnMapping;
		fileName?: string;
		result: BulkResult | null;
	}

	let { table = $bindable(null), mapping = $bindable({}), fileName = $bindable(''), result }: Props = $props();

	const uid = $props.id();
	const PREVIEW_ROWS = 5;
	const maxMegabytes = MAX_CSV_BYTES / (1024 * 1024);

	let fileInput = $state<HTMLInputElement>();
	let chooseButton = $state<HTMLButtonElement>();
	let replaceButton = $state<HTMLButtonElement>();
	let loadError = $state('');
	let loading = $state(false);

	const previewRecords = $derived(result?.records.slice(0, PREVIEW_ROWS) ?? []);

	async function loadFile(file: File) {
		loadError = '';
		if (file.size > MAX_CSV_BYTES) {
			loadError = `That file is larger than ${maxMegabytes} MB. Choose a smaller CSV file.`;
			return;
		}
		loading = true;
		let focusReplacement = false;
		try {
			const parsed = parseCsv(decodeCsv(await file.arrayBuffer()));
			focusReplacement =
				!table && (document.activeElement === chooseButton || document.activeElement === document.body);
			table = parsed;
			mapping = guessMapping(parsed.headers);
			fileName = file.name;
		} catch (error) {
			loadError =
				error instanceof CsvError ? error.message : "We couldn't read that file. Save it as CSV and try again.";
		} finally {
			loading = false;
		}
		if (focusReplacement) {
			await tick();
			replaceButton?.focus();
		}
	}

	function openFilePicker(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
		if (loading) return;
		event.currentTarget.focus();
		fileInput?.click();
	}

	function onPick(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (file) void loadFile(file);
	}

	async function removeFile() {
		table = null;
		mapping = {};
		fileName = '';
		loadError = '';
		await tick();
		chooseButton?.focus();
	}

	function setColumn(key: CertificateFieldKey, header: string) {
		const next: ColumnMapping = { ...mapping };
		if (header === '') delete next[key];
		else next[key] = header;
		mapping = next;
	}

	function plural(count: number, word: string): string {
		return `${count} ${word}${count === 1 ? '' : 's'}`;
	}
</script>

<div class="editor-form">
	<div class="editor-heading">
		<h2>Recipients</h2>
	</div>
	<p class="editor-description">
		One certificate per row. Columns you don't map use the values from the Certificate tab. The file stays in your
		browser and is not saved.
	</p>

	<section class="editor-card" aria-labelledby={`${uid}-file`}>
		<h3 id={`${uid}-file`} class="editor-subheading">CSV file</h3>
		{#if table}
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="min-w-0 text-sm">
					<p class="truncate font-medium text-gray-900">{fileName}</p>
					<p class="text-gray-600">{plural(table.rows.length, 'row')}, {plural(table.headers.length, 'column')}</p>
				</div>
				<div class="flex gap-2">
					<button
						bind:this={replaceButton}
						type="button"
						class="editor-action"
						onclick={openFilePicker}
						aria-disabled={loading}
					>
						Replace file
					</button>
					<button type="button" class="editor-action-danger" onclick={removeFile}>Remove file</button>
				</div>
			</div>
		{:else}
			<div class="editor-empty flex flex-col items-center gap-3">
				<p id={`${uid}-file-hint`}>
					A CSV with a header row, up to {maxMegabytes} MB. Export it from your spreadsheet or sign-in form. Add an award
					column to give each person their own award.
				</p>
				<button
					bind:this={chooseButton}
					type="button"
					class="primary editor-add"
					aria-describedby={`${uid}-file-hint`}
					onclick={openFilePicker}
					aria-disabled={loading}
				>
					{loading ? 'Reading file...' : 'Choose CSV file'}
				</button>
			</div>
		{/if}
		<input
			bind:this={fileInput}
			type="file"
			accept=".csv,text/csv,text/plain"
			class="hidden"
			tabindex="-1"
			aria-hidden="true"
			onchange={onPick}
		/>
		{#if loadError}
			<div class="px-3 py-2 bg-red-50 border border-red-300 text-red-700 rounded text-sm" role="alert">
				{loadError}
			</div>
		{/if}
	</section>

	{#if table}
		<section class="editor-card" aria-labelledby={`${uid}-columns`}>
			<h3 id={`${uid}-columns`} class="editor-subheading">Columns</h3>
			<p class="editor-description">
				Map a column to give each row its own value. For example, an award column with 1st Place for one row and
				Participation for the rest.
			</p>
			<div class="editor-grid">
				{#each certificateFieldKeys as key (key)}
					<div class:editor-span={key === 'recipient'}>
						<label for={`${uid}-${key}`}>
							{certificateFieldLabels[key]}
							{#if key === 'recipient'}<span class="text-red-600" aria-hidden="true">*</span>{/if}
						</label>
						<select
							id={`${uid}-${key}`}
							value={mapping[key] ?? ''}
							required={key === 'recipient'}
							aria-required={key === 'recipient'}
							onchange={(event) => setColumn(key, event.currentTarget.value)}
						>
							<option value="">Use form value</option>
							{#each table.headers as header (header)}
								<option value={header}>{header}</option>
							{/each}
						</select>
					</div>
				{/each}
			</div>
		</section>

		{#if result && (result.errors.length > 0 || result.warnings.length > 0)}
			<div class="flex flex-col gap-2">
				{#if result.errors.length > 0}
					<div class="px-3 py-2 bg-red-50 border border-red-300 text-red-700 rounded text-sm" role="alert">
						<ul class="list-disc space-y-1 pl-5">
							{#each result.errors as error, i (i)}
								<li>{error}</li>
							{/each}
						</ul>
					</div>
				{/if}
				{#if result.warnings.length > 0}
					<div class="px-3 py-2 bg-yellow-100 border border-yellow-400 text-yellow-800 rounded text-sm" role="status">
						<ul class="list-disc space-y-1 pl-5">
							{#each result.warnings as warning, i (i)}
								<li>{warning}</li>
							{/each}
						</ul>
					</div>
				{/if}
			</div>
		{/if}

		{#if previewRecords.length > 0}
			<section class="editor-card" aria-labelledby={`${uid}-preview`}>
				<h3 id={`${uid}-preview`} class="editor-subheading">Preview</h3>
				{#if result && result.records.length > PREVIEW_ROWS}
					<p class="editor-description">First {PREVIEW_ROWS} of {result.records.length} certificates.</p>
				{/if}
				<div class="max-h-64 overflow-auto rounded border border-gray-200 bg-white">
					<table class="w-full border-collapse text-left text-sm">
						<thead class="bg-gray-50 text-gray-700">
							<tr>
								<th scope="col" class="border-b border-gray-200 px-3 py-2 font-medium">Recipient</th>
								<th scope="col" class="border-b border-gray-200 px-3 py-2 font-medium">Award</th>
								<th scope="col" class="border-b border-gray-200 px-3 py-2 font-medium">Event</th>
								<th scope="col" class="border-b border-gray-200 px-3 py-2 font-medium">Date</th>
							</tr>
						</thead>
						<tbody>
							{#each previewRecords as record, i (i)}
								<tr class="border-b border-gray-200 last:border-b-0">
									<td class="px-3 py-2">{record.recipient}</td>
									<td class="px-3 py-2">{record.award}</td>
									<td class="px-3 py-2">{record.event}</td>
									<td class="px-3 py-2">{record.date}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</section>
		{/if}
	{/if}
</div>
