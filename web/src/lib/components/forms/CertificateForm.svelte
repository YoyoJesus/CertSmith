<script lang="ts">
	import type { ColumnMapping } from '$lib/csv';
	import {
		MAX_FIELD_LENGTH,
		placeholderFields,
		type CertificateData,
		type CertificateFieldKey,
		type CertificateMode,
	} from '$lib/types';

	let {
		data = $bindable(),
		mode,
		mapping = {},
	}: { data: CertificateData; mode: CertificateMode; mapping?: ColumnMapping } = $props();
	const uid = $props.id();

	function csvColumn(key: CertificateFieldKey): string | undefined {
		return mode === 'bulk' ? mapping[key] : undefined;
	}
</script>

{#snippet fromCsv(key: CertificateFieldKey)}
	{#if csvColumn(key)}
		<p class="mt-1 text-xs text-gray-500">
			Set per row from the CSV column "{csvColumn(key)}". This value fills rows where that cell is blank.
		</p>
	{/if}
{/snippet}

<div class="editor-form">
	<div class="editor-heading">
		<h2>Certificate</h2>
	</div>
	{#if mode === 'bulk'}
		<p class="editor-description">
			These values fill every certificate. A column you map in the Recipients tab replaces its field, row by row.
		</p>
	{/if}
	<section class="editor-card" aria-labelledby={`${uid}-award`}>
		<h3 id={`${uid}-award`} class="editor-subheading">Award</h3>
		<div class="editor-grid">
			<div class="editor-span">
				<label for={`${uid}-recipient`}>Recipient name</label>
				<input
					id={`${uid}-recipient`}
					type="text"
					bind:value={data.recipient}
					maxlength={MAX_FIELD_LENGTH}
					placeholder={mode === 'bulk' ? 'Taken from your CSV' : placeholderFields.recipient}
					disabled={mode === 'bulk'}
				/>
			</div>
			<div class="editor-span">
				<label for={`${uid}-award-title`}>Award or title</label>
				<input
					id={`${uid}-award-title`}
					type="text"
					bind:value={data.award}
					maxlength={MAX_FIELD_LENGTH}
					placeholder={placeholderFields.award}
					list={`${uid}-award-suggestions`}
				/>
				<datalist id={`${uid}-award-suggestions`}>
					<option value="Certificate of Participation"></option>
					<option value="Certificate of Completion"></option>
					<option value="Certificate of Achievement"></option>
					<option value="1st Place"></option>
					<option value="2nd Place"></option>
					<option value="3rd Place"></option>
				</datalist>
				{@render fromCsv('award')}
			</div>
		</div>
	</section>
	<section class="editor-card" aria-labelledby={`${uid}-event`}>
		<h3 id={`${uid}-event`} class="editor-subheading">Event</h3>
		<div class="editor-grid">
			<div class="editor-span">
				<label for={`${uid}-event-name`}>Event name</label>
				<input
					id={`${uid}-event-name`}
					type="text"
					bind:value={data.event}
					maxlength={MAX_FIELD_LENGTH}
					placeholder={placeholderFields.event}
				/>
				{@render fromCsv('event')}
			</div>
			<div>
				<label for={`${uid}-date`}>Date</label>
				<input
					id={`${uid}-date`}
					type="text"
					bind:value={data.date}
					maxlength={MAX_FIELD_LENGTH}
					placeholder={placeholderFields.date}
				/>
				{@render fromCsv('date')}
			</div>
			<div>
				<label for={`${uid}-org`}>Issuing organization</label>
				<input
					id={`${uid}-org`}
					type="text"
					bind:value={data.org}
					maxlength={MAX_FIELD_LENGTH}
					placeholder={placeholderFields.org}
				/>
				{@render fromCsv('org')}
			</div>
		</div>
	</section>
</div>
