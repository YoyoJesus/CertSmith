<script lang="ts">
	import { MAX_FIELD_LENGTH, type CertificateData } from '$lib/types';

	let { data = $bindable() }: { data: CertificateData } = $props();
	const uid = $props.id();
</script>

<div class="editor-form">
	<div class="editor-heading">
		<h2>Signers</h2>
	</div>
	<p class="editor-description">Each signer gets a signature line. Leave a signer blank to leave it off.</p>
	{#each data.signers as signer, i (i)}
		<section class="editor-card" aria-labelledby={`${uid}-signer-${i}`}>
			<h3 id={`${uid}-signer-${i}`} class="editor-subheading">Signer {i + 1}</h3>
			<div class="editor-grid">
				<div>
					<label for={`${uid}-name-${i}`}>Name</label>
					<input
						id={`${uid}-name-${i}`}
						type="text"
						bind:value={signer.name}
						maxlength={MAX_FIELD_LENGTH}
						placeholder={i === 0 ? 'Sam Organizer' : 'Taylor Advisor'}
					/>
				</div>
				<div>
					<label for={`${uid}-title-${i}`}>Title</label>
					<input
						id={`${uid}-title-${i}`}
						type="text"
						bind:value={signer.title}
						maxlength={MAX_FIELD_LENGTH}
						placeholder={i === 0 ? 'President' : 'Faculty Advisor'}
					/>
				</div>
			</div>
		</section>
	{/each}
</div>
