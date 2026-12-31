<script lang="ts">
	import { ColorField } from 'smithui';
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
				<label class="editor-choice">
					<input type="radio" name={`${uid}-template`} value={template.id} bind:group={data.template} class="mt-0.5" />
					<span>
						<span class="block">{template.label}</span>
						<span class="block text-xs font-normal text-gray-500">{template.description}</span>
					</span>
				</label>
			{/each}
		</div>
	</fieldset>

	<fieldset class="editor-card">
		<legend class="sr-only">Paper size</legend>
		<p class="editor-subheading" aria-hidden="true">Paper size</p>
		<div class="flex flex-col gap-2">
			{#each paperSizes as paper (paper)}
				<label class="editor-choice">
					<input type="radio" name={`${uid}-paper`} value={paper} bind:group={data.paper} class="mt-0.5" />
					<span>
						<span class="block">{paperLabels[paper]}</span>
						<span class="block text-xs font-normal text-gray-500">{paperHints[paper]}</span>
					</span>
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
		<ColorField
			label="Borders, labels, and rules"
			bind:value={() => '#' + shownAccent, (color) => (data.accent = color.slice(1).toLowerCase())}
		/>
	</section>
</div>
