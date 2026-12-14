<script lang="ts">
	import '../app.css';
	import MobileWarning from '$lib/components/MobileWarning.svelte';
	let { children } = $props();
</script>

<svelte:head>
	<title>CertSmith | Event certificate maker</title>
	<meta name="application-name" content="CertSmith" />
	<meta
		name="description"
		content="Make participation, winner, and completion certificates for your event, one at a time or from a CSV, with print-ready Typst PDF export."
	/>
	<meta property="og:title" content="CertSmith" />
	<meta
		property="og:description"
		content="Make print-ready event certificates in the browser, one at a time or from a CSV."
	/>
</svelte:head>

<MobileWarning />

{@render children()}
