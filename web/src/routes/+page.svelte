<script lang="ts">
	import { onMount } from 'svelte';
	import AboutTool from '$lib/components/AboutTool.svelte';
	import AppHeader from '$lib/components/AppHeader.svelte';
	import AppFooter from '$lib/components/AppFooter.svelte';
	import ClearDataModal from '$lib/components/ClearDataModal.svelte';
	import MobileWarning from '$lib/components/MobileWarning.svelte';
	import PreviewPanel from '$lib/components/PreviewPanel.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import StarToast from '$lib/components/StarToast.svelte';
	import TabBar from '$lib/components/TabBar.svelte';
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
	import { OWNED_LOCAL_STORAGE_KEYS, removeOwnedStorageKeys } from '$lib/clear-browser-data';
	import { hasSeenStarPrompt, markStarPromptSeen } from '$lib/star-prompt';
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
	let showCode = $state(false);
	let isCompiling = $state(false);
	let compileError = $state<string | null>(null);
	let preview = $state<CompiledPreview | null>(null);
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
		{ id: 'template', label: 'Template' },
	]);

	const previewScheduler = createPreviewScheduler(compileToPreview, {
		onInvalidate: () => {
			isPreviewLoading = true;
		},
		onResult: (compiled) => {
			const isFirst = !preview;
			preview = compiled;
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
			preview = null;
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
		starPromptSeen = hasSeenStarPrompt(window.localStorage);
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

	function showStarPrompt() {
		if (starPromptSeen) return;
		starPromptSeen = true;
		markStarPromptSeen(window.localStorage);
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
		showCode = false;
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

<!--
	The editor fills exactly one viewport from lg up: main takes the leftover space and
	the two panels scroll inside it. Below lg the panels stack, so the page scrolls
	through them. AboutTool follows the editor at every width.
-->
<div class="min-h-screen lg:h-screen lg:overflow-hidden bg-gray-100 flex flex-col">
	<AppHeader
		{mode}
		onModeChange={changeMode}
		bind:showCode
		{isCompiling}
		{canDownload}
		{compileError}
		pageCount={mode === 'bulk' && canDownload ? records.length : null}
		onDownload={downloadPdfFile}
		onDownloadTypst={downloadTypstFile}
		onClearData={() => (clearDataOpen = true)}
	/>

	<main class="w-full max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 lg:flex-1 lg:min-h-0">
		<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:h-full lg:min-h-0">
			<!-- Form Panel -->
			<div
				class="bg-white rounded-lg shadow p-6 overflow-auto lg:overscroll-contain max-h-[calc(100vh-10rem)] lg:max-h-none lg:h-full"
			>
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
			</div>

			<!-- Preview Panel -->
			<PreviewPanel
				{showCode}
				typstCode={previewCode}
				{preview}
				{isPreviewLoading}
				documentLabel="Certificate"
				note={previewNote}
				emptyMessage={mode === 'bulk' ? 'Add a CSV file in the Recipients tab to preview certificates' : undefined}
			/>
		</div>
	</main>

	<AppFooter />
	<ClearDataModal bind:open={clearDataOpen} onConfirm={clearBrowserData} />
	<StarToast bind:open={starToastOpen} />
</div>

<AboutTool />
