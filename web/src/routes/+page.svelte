<script lang="ts">
	import { onMount, type ComponentProps } from 'svelte';
	import {
		AppFooter,
		AppHeader,
		ConfirmDialog,
		MobileWarning,
		PreviewPanel,
		SegmentedControl,
		StarToast,
		TabBar,
		TwoPanelShell,
		hasSeenStarPrompt,
		markStarPromptSeen,
		removeOwnedStorageKeys,
	} from 'smithui';
	import AboutTool from '$lib/components/AboutTool.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import CertificateForm from '$lib/components/forms/CertificateForm.svelte';
	import LogoForm from '$lib/components/forms/LogoForm.svelte';
	import RecipientsForm from '$lib/components/forms/RecipientsForm.svelte';
	import SignersForm from '$lib/components/forms/SignersForm.svelte';
	import TemplateForm from '$lib/components/forms/TemplateForm.svelte';
	import {
		compileToPdf,
		compileToPreview,
		downloadPdf,
		initCompiler,
		setDocumentFonts,
		setDocumentLogo,
		type CompiledPreview,
	} from '$lib/pdf-compiler';
	import { createPreviewScheduler } from '$lib/preview-scheduler';
	import { downloadBlob } from '$lib/browser-download';
	import { footerStore } from '$lib/footer-store';
	import { loadCertificateData, saveCertificateData } from '$lib/certificate-store';
	import { REPO_URL, TOOLSMITH_URL } from '$lib/site';
	import { OWNED_LOCAL_STORAGE_KEYS, STAR_PROMPT_STORAGE_KEY } from '$lib/storage-keys';
	import { buildRecords, canDownloadBulk, type ColumnMapping, type CsvTable } from '$lib/csv';
	import { fileStem } from '$lib/filename';
	import type { Logo } from '$lib/logo';
	import { getTemplate } from '$lib/templates';
	import { generateTypstCode } from '$lib/typst-generator';
	import {
		certificateFieldKeys,
		defaultCertificateData,
		placeholderFields,
		type CertificateData,
		type CertificateFields,
		type CertificateMode,
	} from '$lib/types';

	// A bulk preview shows only the first few certificates; the download has them all.
	const BULK_PREVIEW_COUNT = 3;

	let data: CertificateData = $state(defaultCertificateData());
	let mode = $state<CertificateMode>('single');
	let logo = $state<Logo | null>(null);
	let csvTable = $state<CsvTable | null>(null);
	let csvMapping = $state<ColumnMapping>({});
	let csvFileName = $state('');
	let activeTab = $state('certificate');
	let view = $state<'preview' | 'code'>('preview');
	let menuButton = $state<HTMLButtonElement>();
	let isCompiling = $state(false);
	let compileError = $state<string | null>(null);
	let compiledPreview = $state<CompiledPreview | null>(null);
	let isPreviewLoading = $state(true);
	let clearDataOpen = $state(false);
	let starToastOpen = $state(false);
	let starPromptSeen = true;
	let loaded = false;

	let formFields = $derived<CertificateFields>({
		recipient: data.recipient,
		award: data.award,
		event: data.event,
		date: data.date,
		org: data.org,
	});
	// Recipient names only come from the CSV in bulk mode, never from the single-certificate field.
	let bulk = $derived(
		mode === 'bulk' && csvTable ? buildRecords(csvTable, csvMapping, { ...formFields, recipient: '' }) : null,
	);
	let records = $derived(mode === 'single' ? [formFields] : (bulk?.records ?? []));
	let previewRecords = $derived(mode === 'bulk' ? records.slice(0, BULK_PREVIEW_COUNT) : records);
	let logoPath = $derived(logo?.path ?? null);
	let previewCode = $derived(generateTypstCode(data, previewRecords, { logoPath }));
	let canDownload = $derived(mode === 'single' || canDownloadBulk(bulk));
	let previewNote = $derived(
		mode === 'bulk' && records.length > previewRecords.length
			? `Showing the first ${previewRecords.length} of ${records.length}. The PDF has all of them.`
			: '',
	);

	let tabs = $derived([
		...(mode === 'bulk' ? [{ id: 'recipients', label: 'Recipients' }] : []),
		{ id: 'certificate', label: 'Certificate' },
		{ id: 'signers', label: 'Signers' },
		{ id: 'logo', label: 'Logo' },
		{ id: 'template', label: 'Template', group: 'appearance' as const },
	]);

	let menu: ComponentProps<typeof AppHeader>['menu'] = $derived([
		{
			label: 'Other formats',
			items: [
				{
					label: canDownload ? 'Download Typst' : 'Download Typst (unavailable)',
					hint: canDownload
						? 'Typst source for every certificate'
						: 'Load a CSV with a recipient name in every row to enable this download',
					onSelect: downloadTypstFile,
				},
			],
		},
		{
			label: 'View',
			items: [
				{
					label: $footerStore ? 'Show footer' : 'Hide footer',
					hint: 'Credits, version, and source link',
					onSelect: toggleFooter,
				},
				{ label: 'More free tools', hint: 'The other Toolsmith apps', href: TOOLSMITH_URL },
			],
		},
		{
			label: 'Your data',
			items: [
				{
					label: 'Delete saved data',
					hint: 'Remove saved data from this browser',
					danger: true,
					onSelect: () => (clearDataOpen = true),
				},
			],
		},
	]);

	const previewScheduler = createPreviewScheduler(compileToPreview, {
		onInvalidate: () => {
			isPreviewLoading = true;
		},
		onResult: (compiled) => {
			const isFirst = !compiledPreview;
			compiledPreview = compiled;
			compileError = null;
			// A blank form needs almost no fonts, so fetch the rest before the first edit asks for them.
			if (isFirst) void compileToPreview(sampleCode()).catch(() => {});
		},
		onError: (error) => {
			console.error('SVG preview failed:', error);
			compileError = 'The preview could not be built. Try again, or reload the page.';
		},
		onSettled: () => (isPreviewLoading = false),
	});

	$effect(() => {
		setDocumentFonts(getTemplate(data.template).fonts);
		setDocumentLogo(logo);
		if (previewRecords.length === 0) {
			previewScheduler.dispose();
			compiledPreview = null;
			isPreviewLoading = false;
			return;
		}
		previewScheduler.schedule(previewCode);
	});

	function sampleCode(): string {
		const signers: CertificateData['signers'] = [
			{ name: 'Name', title: 'Title' },
			{ name: '', title: '' },
		];
		return generateTypstCode({ ...data, signers }, [placeholderFields], { logoPath });
	}

	onMount(() => {
		footerStore.loadFromStorage();
		// Anything already here was typed into the prerendered form before the page became interactive.
		const typed = Object.fromEntries(certificateFieldKeys.flatMap((key) => (data[key] ? [[key, data[key]]] : [])));
		data = { ...loadCertificateData(window.localStorage), ...typed };
		starPromptSeen = hasSeenStarPrompt(window.localStorage, STAR_PROMPT_STORAGE_KEY);
		loaded = true;
		initCompiler().catch((error) => {
			console.error(error);
			compileError = 'The Typst compiler could not load. Check your connection and reload the page.';
		});
		return () => previewScheduler.dispose();
	});

	$effect(() => {
		const snapshot = $state.snapshot(data);
		if (loaded) saveCertificateData(window.localStorage, snapshot);
	});

	function changeMode(next: CertificateMode) {
		mode = next;
		activeTab = next === 'bulk' ? 'recipients' : 'certificate';
	}

	function toggleFooter() {
		footerStore.toggle();
		footerStore.saveToStorage();
	}

	// Hiding the footer removes the focused button, so focus moves to the menu that brings the footer back.
	function hideFooter() {
		toggleFooter();
		menuButton?.focus();
	}

	function showStarPrompt() {
		if (starPromptSeen) return;
		starPromptSeen = true;
		markStarPromptSeen(window.localStorage, STAR_PROMPT_STORAGE_KEY);
		starToastOpen = true;
	}

	function downloadName(extension: string): string {
		if (mode === 'single') return `${fileStem(data.recipient, 'certificate')}-certificate.${extension}`;
		return `${fileStem(data.event, 'event')}-certificates.${extension}`;
	}

	async function downloadPdfFile() {
		if (!canDownload) return;
		isCompiling = true;
		compileError = null;
		try {
			setDocumentFonts(getTemplate(data.template).fonts);
			setDocumentLogo(logo);
			const pdf = await compileToPdf(generateTypstCode(data, records, { logoPath }));
			downloadPdf(pdf, downloadName('pdf'));
			showStarPrompt();
		} catch (error) {
			console.error('PDF compilation failed:', error);
			compileError = 'The PDF could not be built. Try again, or reload the page.';
		} finally {
			isCompiling = false;
		}
	}

	function downloadTypstFile() {
		if (!canDownload || isCompiling) return;
		const source = generateTypstCode(data, records, { logoPath });
		downloadBlob(new Blob([source], { type: 'text/plain;charset=utf-8' }), downloadName('typ'));
	}

	function clearBrowserData(): string | null {
		let failed: string[] = [...OWNED_LOCAL_STORAGE_KEYS];
		try {
			failed = removeOwnedStorageKeys(window.localStorage, OWNED_LOCAL_STORAGE_KEYS).failed;
		} catch {
			/* Storage access can be blocked by the browser. */
		}
		loaded = false;
		data = defaultCertificateData();
		logo = null;
		csvTable = null;
		csvMapping = {};
		csvFileName = '';
		footerStore.reset();
		changeMode('single');
		view = 'preview';
		compileError = null;
		starToastOpen = false;
		starPromptSeen = false;
		// Saving resumes with the next edit, not with the reset itself.
		queueMicrotask(() => (loaded = true));
		if (failed.length) {
			return 'The page was reset, but browser storage could not confirm removal of all saved data. Check your browser storage settings and try again.';
		}
		return null;
	}
</script>

<Seo
	title="Bulk Certificate Maker from CSV, Free PDF | CertSmith"
	description="Make event certificates in bulk from a CSV, or one at a time, and download a print-ready PDF. Free, no account, and your files stay in your browser."
	path="/"
/>

<MobileWarning />

{#snippet external(href: string, label: string)}
	<a {href} target="_blank" rel="noopener noreferrer">{label}</a>
{/snippet}

<TwoPanelShell>
	{#snippet header()}
		<AppHeader
			brand="CertSmith"
			title="Free bulk certificate maker"
			{menu}
			primary={{
				label: isCompiling ? 'Generating...' : 'Download PDF',
				onSelect: downloadPdfFile,
				disabled: isCompiling || !canDownload,
			}}
			bind:menuButton
		>
			{#snippet titleActions()}
				<SegmentedControl
					label="Certificates to make"
					options={[
						{ id: 'single', label: 'Single' },
						{ id: 'bulk', label: 'From CSV' },
					]}
					bind:value={() => mode, changeMode}
				/>
			{/snippet}
			{#snippet viewActions()}
				<SegmentedControl
					label="Right panel view"
					options={[
						{ id: 'preview', label: 'Preview' },
						{ id: 'code', label: 'Code' },
					]}
					bind:value={view}
				/>
			{/snippet}
			{#if compileError}
				<div class="mt-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
					{compileError}
				</div>
			{/if}
			{#if mode === 'bulk' && canDownload}
				<p class="mt-2 text-sm text-gray-600" aria-live="polite">
					The PDF will have {records.length}
					{records.length === 1 ? 'page' : 'pages'}, one per certificate.
				</p>
			{/if}
		</AppHeader>
	{/snippet}

	{#snippet left()}
		<TabBar {tabs} bind:activeTab />

		{#if activeTab === 'recipients' && mode === 'bulk'}
			<RecipientsForm bind:table={csvTable} bind:mapping={csvMapping} bind:fileName={csvFileName} result={bulk} />
		{:else if activeTab === 'signers'}
			<SignersForm bind:data />
		{:else if activeTab === 'logo'}
			<LogoForm bind:logo />
		{:else if activeTab === 'template'}
			<TemplateForm bind:data />
		{:else}
			<CertificateForm bind:data {mode} mapping={csvMapping} />
		{/if}
	{/snippet}

	{#snippet preview()}
		<!-- 660px shows an 11 in landscape page at the scale the other tools use for an 8.5 in portrait page. -->
		<PreviewPanel
			showCode={view === 'code'}
			typstCode={previewCode}
			preview={compiledPreview}
			{isPreviewLoading}
			documentLabel="Certificate"
			note={previewNote}
			emptyMessage={mode === 'bulk' ? 'Add a CSV file in the Recipients tab to preview certificates' : undefined}
			baseWidth={660}
		/>
	{/snippet}

	{#snippet footer()}
		<AppFooter hidden={$footerStore} onHide={hideFooter} name="CertSmith" version={__APP_VERSION__} repoUrl={REPO_URL}>
			<span>by {@render external('https://asternberg.xyz', 'Austin Sternberg')}</span>
			<span>Built with {@render external('https://typst.app', 'Typst')}</span>
			<span><a href="#about">How it works</a></span>
			<span>{@render external(TOOLSMITH_URL, 'More free tools')}</span>
			<span>Certificates are built in your browser. Your CSV and logo are not uploaded anywhere.</span>
		</AppFooter>
	{/snippet}
</TwoPanelShell>

<ConfirmDialog
	bind:open={clearDataOpen}
	title="Delete saved data?"
	confirmLabel="Delete saved data"
	onConfirm={clearBrowserData}
>
	<p>This permanently deletes data saved in this browser:</p>
	<ul class="list-disc space-y-1 pl-5">
		<li>the certificate form, signers, template, and paper size</li>
		<li>display preferences such as the hidden footer</li>
	</ul>
	<p>A logo or CSV file you added is never saved, and is removed from this page too.</p>
</ConfirmDialog>
<StarToast bind:open={starToastOpen} title="CertSmith" repoUrl={REPO_URL} />

<AboutTool />
