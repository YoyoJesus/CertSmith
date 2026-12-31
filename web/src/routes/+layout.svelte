<script lang="ts">
	import '../app.css';
	let { children } = $props();
</script>

<svelte:head>
	<meta name="application-name" content="CertSmith" />
</svelte:head>

{@render children()}
