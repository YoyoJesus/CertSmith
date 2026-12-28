<script lang="ts">
	import { readLogo, type Logo } from '$lib/logo';

	let { logo = $bindable() }: { logo: Logo | null } = $props();
	const uid = $props.id();
	let error = $state('');
	let previewUrl = $state('');
	let input = $state<HTMLInputElement>();

	$effect(() => {
		if (!logo) return;
		const url = URL.createObjectURL(
			new Blob([new Uint8Array(logo.bytes)], { type: `image/${logo.kind === 'jpg' ? 'jpeg' : 'png'}` }),
		);
		previewUrl = url;
		return () => URL.revokeObjectURL(url);
	});

	async function choose(event: Event & { currentTarget: HTMLInputElement }) {
		const fileInput = event.currentTarget;
		const file = fileInput.files?.[0];
		error = '';
		if (!file) return;
		const result = readLogo(new Uint8Array(await file.arrayBuffer()));
		if ('error' in result) {
			error = result.error;
			fileInput.value = '';
			return;
		}
		logo = result;
	}

	function remove() {
		logo = null;
		previewUrl = '';
		error = '';
		if (input) input.value = '';
	}
</script>

<div class="editor-form">
	<div class="editor-heading">
		<h2>Logo</h2>
		{#if logo}
			<button type="button" class="editor-action-danger" onclick={remove}>Remove logo</button>
		{/if}
	</div>
	<p class="editor-description">
		Optional. A PNG or JPEG up to 2 MB, such as your club's logo. A transparent PNG looks best. The file stays in this
		page and is not saved.
	</p>
	<section class="editor-card" aria-labelledby={`${uid}-logo`}>
		<h3 id={`${uid}-logo`} class="editor-subheading">Image</h3>
		<div>
			<label for={`${uid}-file`}>{logo ? 'Replace logo' : 'Choose a logo'}</label>
			<input
				bind:this={input}
				id={`${uid}-file`}
				type="file"
				accept="image/png,image/jpeg"
				onchange={choose}
				aria-describedby={error ? `${uid}-error` : undefined}
			/>
		</div>
		{#if error}
			<p
				id={`${uid}-error`}
				class="px-3 py-2 bg-red-50 border border-red-300 text-red-700 rounded text-sm"
				role="alert"
			>
				{error}
			</p>
		{/if}
		{#if logo && previewUrl}
			<img
				src={previewUrl}
				alt="Uploaded logo"
				class="h-20 w-auto self-start rounded border border-gray-200 bg-white p-1"
			/>
		{:else if !error}
			<p class="editor-empty">No logo. Certificates print without one.</p>
		{/if}
	</section>
</div>
