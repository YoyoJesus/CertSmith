<script lang="ts">
	import { templates, getTemplate } from '$lib/templates';
	import { paperLabels, paperSizes, type CertificateData } from '$lib/types';

	let { data = $bindable() }: { data: CertificateData } = $props();
	const uid = $props.id();
	let templateAccent = $derived(getTemplate(data.template).defaultAccent);
	let shownAccent = $derived(data.accent || templateAccent);

	const paperHints: Record<string, string> = {
		'us-letter': '11 × 8.5 in, landscape',
		a4: '297 × 210 mm, landscape',
	};
</script>

<div class="editor-form">
	<div class="editor-heading">
		<h2>Template</h2>
	</div>
	<fieldset class="editor-card">
		<legend class="sr-only">Layout</legend>
		<p class="editor-subheading" aria-hidden="true">Layout</p>
		<div class="flex flex-col gap-2">
			{#each templates as template (template.id)}
				<label
					class="flex cursor-pointer items-start gap-3 rounded-lg border bg-white p-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-blue-500 {data.template ===
					template.id
						? 'border-blue-300 bg-blue-50'
						: 'border-gray-200 hover:bg-gray-100'}"
				>
					<input
						type="radio"
						name={`${uid}-template`}
						value={template.id}
						bind:group={data.template}
						class="mt-0.5 accent-blue-600"
					/>
					<span>
						<span class="block text-sm font-medium text-gray-800">{template.label}</span>
						<span class="block text-xs text-gray-500">{template.description}</span>
					</span>
				</label>
			{/each}
		</div>
	</fieldset>

	<fieldset class="editor-card">
		<legend class="sr-only">Paper size</legend>
		<p class="editor-subheading" aria-hidden="true">Paper size</p>
		<div class="flex flex-col gap-1">
			{#each paperSizes as paper (paper)}
				<label class="flex cursor-pointer items-center gap-2 py-1 text-sm text-gray-700">
					<input type="radio" name={`${uid}-paper`} value={paper} bind:group={data.paper} class="accent-blue-600" />
					{paperLabels[paper]}
					<span class="text-xs text-gray-500">{paperHints[paper]}</span>
				</label>
			{/each}
		</div>
	</fieldset>

	<section class="editor-card" aria-labelledby={`${uid}-colors`}>
		<div class="flex items-center justify-between gap-3">
			<h3 id={`${uid}-colors`} class="editor-subheading">Accent color</h3>
			{#if data.accent}
				<button type="button" class="editor-action" onclick={() => (data.accent = '')}>Use template color</button>
			{/if}
		</div>
		<div class="flex items-center gap-3">
			<label for={`${uid}-accent-picker`} class="flex-1 text-sm text-gray-700">Borders, labels, and rules</label>
			<input
				id={`${uid}-accent-picker`}
				aria-label="Accent color picker"
				type="color"
				value={'#' + shownAccent}
				oninput={(e) => (data.accent = e.currentTarget.value.replace('#', '').toLowerCase())}
				class="h-8 w-8 cursor-pointer rounded-md border border-gray-300 bg-white p-0.5"
			/>
			<input
				aria-label="Accent color hex value"
				value={shownAccent}
				oninput={(e) => {
					const v = e.currentTarget.value.replace('#', '');
					if (/^[0-9a-fA-F]{6}$/.test(v)) data.accent = v.toLowerCase();
				}}
				maxlength={7}
				class="w-24! font-mono text-xs"
				placeholder="rrggbb"
			/>
		</div>
	</section>
</div>
