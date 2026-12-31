<script lang="ts">
	import { tick } from 'svelte';
	import { nextMenuIndex } from '$lib/menu-navigation';
	import { footerStore } from '$lib/footer-store';
	import { TOOLSMITH_URL } from '$lib/site';
	import type { CertificateMode } from '$lib/types';

	const modes: { id: CertificateMode; label: string }[] = [
		{ id: 'single', label: 'Single' },
		{ id: 'bulk', label: 'From CSV' },
	];

	let {
		mode,
		onModeChange,
		showCode = $bindable(),
		isCompiling,
		canDownload,
		compileError,
		pageCount,
		onDownload,
		onDownloadTypst,
		onClearData,
	}: {
		mode: CertificateMode;
		onModeChange: (mode: CertificateMode) => void;
		showCode: boolean;
		isCompiling: boolean;
		canDownload: boolean;
		compileError: string | null;
		pageCount: number | null;
		onDownload: () => void;
		onDownloadTypst: () => void;
		onClearData: () => void;
	} = $props();

	let downloadsDisabled = $derived(isCompiling || !canDownload);
	let menuOpen = $state(false);
	let menuButton = $state<HTMLButtonElement>();
	let menuPanel = $state<HTMLDivElement>();

	// Items hidden by a breakpoint are skipped so the arrow keys only reach what is shown.
	function menuItems() {
		return Array.from(menuPanel?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []).filter(
			(item) => item.getClientRects().length > 0,
		);
	}

	async function openMenu(focus: 'first' | 'last' = 'first') {
		menuOpen = true;
		await tick();
		const items = menuItems();
		items[focus === 'first' ? 0 : items.length - 1]?.focus();
	}

	function closeMenu(restoreFocus = true) {
		if (!menuOpen) return;
		menuOpen = false;
		if (restoreFocus) menuButton?.focus();
	}

	// Focus returns to the trigger before the action runs, so a dialog it opens restores focus there.
	function choose(action: () => void) {
		closeMenu();
		action();
	}

	function toggleFooter() {
		footerStore.toggle();
		footerStore.saveToStorage();
	}

	function onMenuButtonKeydown(event: KeyboardEvent) {
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
		event.preventDefault();
		void openMenu(event.key === 'ArrowDown' ? 'first' : 'last');
	}

	function onMenuKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			closeMenu();
			return;
		}
		// Tab leaves the menu from the trigger's place in the tab order.
		if (event.key === 'Tab') {
			closeMenu();
			return;
		}
		const items = menuItems();
		const next = nextMenuIndex(event.key, items.indexOf(document.activeElement as HTMLElement), items.length);
		if (next === null) return;
		event.preventDefault();
		items[next].focus();
	}

	function isInsideMenu(target: EventTarget | null) {
		return target instanceof Node && (menuPanel?.contains(target) || menuButton?.contains(target));
	}

	$effect(() => {
		if (!menuOpen) return;
		const dismiss = (event: PointerEvent) => {
			if (!isInsideMenu(event.target)) closeMenu(false);
		};
		document.addEventListener('pointerdown', dismiss);
		return () => document.removeEventListener('pointerdown', dismiss);
	});
</script>

{#snippet menuItem(label: string, hint: string, action: () => void, unavailable = false)}
	<button
		type="button"
		role="menuitem"
		tabindex="-1"
		aria-disabled={unavailable}
		class="menu-item block w-full text-left hover:bg-gray-100 focus:bg-blue-50 focus:outline-none aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
		onclick={() => {
			if (!unavailable) choose(action);
		}}
	>
		<span class="block text-sm font-medium text-gray-900">{label}</span>
		<span class="block text-xs text-gray-500">{hint}</span>
	</button>
{/snippet}

<header class="relative z-30 bg-white shadow-sm">
	<div class="max-w-7xl mx-auto px-4 py-3 sm:px-6 lg:px-8">
		<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
			<div class="flex flex-wrap items-center gap-x-3 gap-y-2 lg:gap-x-4">
				<div>
					<p class="text-xl leading-none font-bold text-gray-900">CertSmith</p>
					<h1 class="mt-1 text-xs leading-none text-gray-600">Free bulk certificate maker</h1>
				</div>
				<div class="flex rounded-md bg-gray-200 p-0.5" role="group" aria-label="Certificates to make">
					{#each modes as option}
						<button
							class="segment text-sm {mode === option.id
								? 'bg-white text-gray-900 shadow-sm'
								: 'text-gray-600 hover:text-gray-900'}"
							aria-pressed={mode === option.id}
							onclick={() => onModeChange(option.id)}
						>
							{option.label}
						</button>
					{/each}
				</div>
			</div>
			<div class="relative ml-auto flex items-center gap-2 max-sm:w-full max-sm:flex-wrap">
				<div class="flex rounded-md bg-gray-200 p-0.5" role="group" aria-label="Right panel view">
					<button
						class="segment text-sm {showCode
							? 'text-gray-600 hover:text-gray-900'
							: 'bg-white text-gray-900 shadow-sm'}"
						aria-pressed={!showCode}
						onclick={() => (showCode = false)}
					>
						Preview
					</button>
					<button
						class="segment text-sm {showCode
							? 'bg-white text-gray-900 shadow-sm'
							: 'text-gray-600 hover:text-gray-900'}"
						aria-pressed={showCode}
						onclick={() => (showCode = true)}
					>
						Code
					</button>
				</div>
				<button
					bind:this={menuButton}
					class="secondary compact text-sm inline-flex items-center gap-1 max-sm:ml-auto"
					aria-haspopup="menu"
					aria-expanded={menuOpen}
					aria-controls="header-more-menu"
					onclick={() => (menuOpen ? closeMenu() : void openMenu())}
					onkeydown={onMenuButtonKeydown}
				>
					More
					<svg
						class="disclosure-chevron h-4 w-4"
						viewBox="0 0 20 20"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						aria-hidden="true"
					>
						<path stroke-linecap="round" stroke-linejoin="round" d="m5 7.5 5 5 5-5" />
					</svg>
				</button>
				<button class="primary compact text-sm disabled:opacity-60" onclick={onDownload} disabled={downloadsDisabled}>
					{isCompiling ? 'Generating...' : 'Download PDF'}
				</button>
				{#if menuOpen}
					<div
						bind:this={menuPanel}
						id="header-more-menu"
						class="absolute right-0 top-full z-40 mt-2 max-h-[70vh] w-72 max-w-full overflow-y-auto rounded-lg border border-gray-200 bg-white p-1 shadow-lg sm:max-w-none"
						role="menu"
						aria-label="More actions"
						tabindex="-1"
						onkeydown={onMenuKeydown}
						onfocusout={(event) => {
							if (event.relatedTarget && !isInsideMenu(event.relatedTarget)) closeMenu(false);
						}}
					>
						<div role="group" aria-labelledby="header-menu-formats">
							<p id="header-menu-formats" class="menu-heading">Other formats</p>
							{@render menuItem(
								'Download Typst',
								'Typst source for every certificate',
								onDownloadTypst,
								downloadsDisabled,
							)}
						</div>
						<div class="my-1 border-t border-gray-200" role="separator"></div>
						<div role="group" aria-labelledby="header-menu-view">
							<p id="header-menu-view" class="menu-heading">View</p>
							{@render menuItem(
								$footerStore ? 'Show footer' : 'Hide footer',
								'Credits, version, and source link',
								toggleFooter,
							)}
							<a
								href={TOOLSMITH_URL}
								target="_blank"
								rel="noopener noreferrer"
								onclick={() => closeMenu()}
								role="menuitem"
								tabindex="-1"
								class="menu-item block hover:bg-gray-100 focus:bg-blue-50 focus:outline-none"
							>
								<span class="block text-sm font-medium text-gray-900">More free tools</span>
								<span class="block text-xs text-gray-500">The other Toolsmith apps</span>
							</a>
						</div>
						<div class="my-1 border-t border-gray-200" role="separator"></div>
						<div role="group" aria-labelledby="header-menu-data">
							<p id="header-menu-data" class="menu-heading">Your data</p>
							<button
								type="button"
								role="menuitem"
								tabindex="-1"
								class="menu-item block w-full text-left text-red-700 hover:bg-red-50 focus:bg-red-50 focus:outline-none"
								onclick={() => choose(onClearData)}
							>
								<span class="block text-sm font-medium">Delete saved data</span>
								<span class="block text-xs text-red-600">Remove saved data from this browser</span>
							</button>
						</div>
					</div>
				{/if}
			</div>
		</div>
		{#if compileError}
			<div class="mt-3 px-3 py-2 bg-red-50 border border-red-300 text-red-700 rounded text-sm" role="alert">
				{compileError}
			</div>
		{/if}
		{#if pageCount !== null && mode === 'bulk'}
			<p class="mt-2 text-sm text-gray-600" aria-live="polite">
				The PDF will have {pageCount}
				{pageCount === 1 ? 'page' : 'pages'}, one per certificate.
			</p>
		{/if}
	</div>
</header>

<style>
	.disclosure-chevron {
		transform: rotate(0deg);
	}

	button[aria-expanded='true'] .disclosure-chevron {
		transform: rotate(180deg);
	}

	/* The global button rule in app.css is unlayered, so these sizes are set here rather than with utilities. */
	.segment {
		padding: 0.375rem 0.75rem;
	}

	.compact {
		padding: 0.5rem 0.75rem;
		white-space: nowrap;
	}

	/* Phone widths: keep both rows of the bar inside a 360px viewport. */
	@media (width < 40rem) {
		.segment,
		.compact {
			padding-inline: 0.5rem;
		}
	}

	.menu-item {
		padding: 0.5rem 0.75rem;
		font-weight: 400;
	}

	.menu-heading {
		padding: 0.375rem 0.75rem 0.125rem;
		font-size: 0.75rem;
		font-weight: 600;
		letter-spacing: 0.025em;
		text-transform: uppercase;
		color: var(--color-gray-500);
	}

	/* Animate paint only: focus and dismissal remain immediate, with no lingering menu. */
	@media (prefers-reduced-motion: no-preference) {
		button {
			transition:
				background-color 140ms ease-out,
				color 140ms ease-out,
				box-shadow 140ms ease-out,
				opacity 140ms ease-out,
				transform 100ms ease-out;
		}

		button:active:not(:disabled) {
			transform: translateY(1px);
		}

		.disclosure-chevron {
			transition: transform 160ms ease-out;
		}

		#header-more-menu {
			animation: menu-reveal 160ms ease-out;
		}
	}

	@keyframes menu-reveal {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		button {
			transition: none;
		}
	}
</style>
