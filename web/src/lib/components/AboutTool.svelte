<!-- Prerendered below the editor, so it is readable without JavaScript and stays put when the footer is hidden. -->
<script lang="ts">
	import { GuideSection } from 'smithui';
	import { MAX_CSV_BYTES, MAX_CSV_ROWS } from '$lib/csv';
	import { REPO_URL, SITE_URL, TOOLSMITH_URL } from '$lib/site';

	const maxMegabytes = MAX_CSV_BYTES / (1024 * 1024);
	const sampleCsv = `Name,Award
Alex Example,Certificate of Participation
Jordan Rivera,1st Place
Sam Sample,Best Hardware Hack`;

	const structuredData = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'WebApplication',
		name: 'CertSmith',
		url: `${SITE_URL}/`,
		description: 'Makes event certificates one at a time or in bulk from a CSV file, and exports them as a PDF.',
		image: `${SITE_URL}/og-image.png`,
		applicationCategory: 'BusinessApplication',
		operatingSystem: 'Any',
		browserRequirements: 'Requires JavaScript and WebAssembly',
		isAccessibleForFree: true,
		offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
		featureList: [
			`Bulk certificates from a CSV file, up to ${MAX_CSV_ROWS} rows`,
			'A different award for each recipient',
			'Live preview',
			'PDF and Typst source export',
			'US Letter and A4 landscape',
		],
	});
</script>

<svelte:head>
	{@html `<script type="application/ld+json">${structuredData}</` + 'script>'}
</svelte:head>

<div id="about">
	<GuideSection
		id="about-heading"
		title="How to make certificates from a CSV"
		image={{
			src: '/sample-certificate.webp',
			alt: 'Certificate of Participation for Alex Example at Fall Hackathon, in a double-rule border with two signature lines',
			width: 1100,
			height: 850,
		}}
		caption="The first row of the example file in the Classic layout. Modern and Award layouts are also included."
	>
		{#snippet steps()}
			<li>
				Choose <strong>From CSV</strong> and add a CSV file with a header row and one person per row. For a single
				certificate, stay on <strong>Single</strong> and type the name.
			</li>
			<li>
				Check the columns. CertSmith matches common headers such as Name, Award, and Date, and you can change any match.
				Columns you leave out use the values you type in the form.
			</li>
			<li>Add up to two signers and a logo, then pick a layout, paper size, and accent color.</li>
			<li>Check the first few in the preview, then download one PDF with a page for each person.</li>
		{/snippet}

		{#snippet afterSteps()}
			<p class="mt-4">
				Running a hackathon? See
				<a href="/hackathon-certificates" target="_blank">how to handle winners, teams, and sponsor prizes</a> in one file.
			</p>
			<h3 class="mt-6 font-semibold text-gray-900">Example file</h3>
			<pre
				class="mt-2 overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800">{sampleCsv}</pre>
		{/snippet}

		<h2>What sets CertSmith apart</h2>
		<dl class="mt-4 grid gap-x-12 gap-y-6 md:grid-cols-2">
			<div>
				<dt class="font-semibold text-gray-900">Your attendee list stays with you</dt>
				<dd class="mt-1">
					The PDF is built by your browser. CSV files and logos are not uploaded or saved, and reloading the page clears
					them.
				</dd>
			</div>
			<div>
				<dt class="font-semibold text-gray-900">Awards can differ by row</dt>
				<dd class="mt-1">
					An award column lets winners and participants share one file. Event, date, and organization can vary by row
					too.
				</dd>
			</div>
			<div>
				<dt class="font-semibold text-gray-900">Missing names are caught first</dt>
				<dd class="mt-1">
					If a row has no recipient name, CertSmith tells you the spreadsheet row and holds the PDF until you fix it.
				</dd>
			</div>
			<div>
				<dt class="font-semibold text-gray-900">The source is yours to edit</dt>
				<dd class="mt-1">
					Besides the PDF, you can download the <a href="https://typst.app" target="_blank" rel="noopener noreferrer">
						Typst
					</a> source and change the layout yourself.
				</dd>
			</div>
		</dl>

		{#snippet faq()}
			<div>
				<dt>Is it free?</dt>
				<dd>
					Yes. There is no account, payment, or watermark, and the
					<a href={REPO_URL} target="_blank" rel="noopener noreferrer">code is open source</a>.
				</dd>
			</div>
			<div>
				<dt>How many certificates can I make at once?</dt>
				<dd>
					Up to {MAX_CSV_ROWS} rows per CSV file, and files up to {maxMegabytes} MB. Split a longer list into several files.
				</dd>
			</div>
			<div>
				<dt>Can I use an Excel or Google Sheets list?</dt>
				<dd>
					Yes, after you save or download it as a CSV. In Excel, choose the CSV UTF-8 format so accented names are read
					correctly.
				</dd>
			</div>
			<div>
				<dt>Do I get a separate PDF for each person?</dt>
				<dd>
					A CSV makes one combined PDF, which is convenient for printing. CertSmith does not split it or email it to
					recipients.
				</dd>
			</div>
			<div>
				<dt>What does my browser remember?</dt>
				<dd>
					The form, signers, and layout choices are kept in this browser's storage so you can pick up where you left
					off. Clear them with More, then Delete saved data.
				</dd>
			</div>
			<div>
				<dt>Are there limits on names and paper?</dt>
				<dd>
					Certificates are landscape, on US Letter or A4. The included fonts do not cover Chinese, Japanese, or Korean
					characters.
				</dd>
			</div>
		{/snippet}

		{#snippet links()}
			<a href="/hackathon-certificates" target="_blank">Hackathon certificates for winners and participants</a>
			<a href={TOOLSMITH_URL} target="_blank" rel="noopener noreferrer">More free tools</a>
		{/snippet}
	</GuideSection>
</div>
