<!-- Prerendered below the editor, so it is readable without JavaScript and stays put when the footer is hidden. -->
<script lang="ts">
	import { MAX_CSV_BYTES, MAX_CSV_ROWS } from '$lib/csv';
	import { SITE_URL, TOOLSMITH_URL } from '$lib/site';

	const linkClass =
		'rounded-sm text-blue-700 underline underline-offset-2 hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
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

<section id="about" aria-labelledby="about-heading" class="border-t border-gray-200 bg-white text-gray-700">
	<div class="mx-auto flex max-w-7xl flex-col gap-12 px-4 py-12 sm:px-6 lg:px-8">
		<div class="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
			<div class="min-w-0">
				<h2 id="about-heading" class="text-2xl font-bold text-gray-900">How to make certificates from a CSV</h2>
				<ol class="mt-4 list-decimal space-y-3 pl-5">
					<li>
						Choose <strong>From CSV</strong> and add a CSV file with a header row and one person per row. For a single
						certificate, stay on <strong>Single</strong> and type the name.
					</li>
					<li>
						Check the columns. CertSmith matches common headers such as Name, Award, and Date, and you can change any
						match. Columns you leave out use the values you type in the form.
					</li>
					<li>Add up to two signers and a logo, then pick a layout, paper size, and accent color.</li>
					<li>Check the first few in the preview, then download one PDF with a page for each person.</li>
				</ol>
				<p class="mt-4">
					Running a hackathon? See
					<a href="/hackathon-certificates" target="_blank" class={linkClass}>
						how to handle winners, teams, and sponsor prizes
					</a> in one file.
				</p>
				<h3 class="mt-6 font-semibold text-gray-900">Example file</h3>
				<pre
					class="mt-2 overflow-x-auto rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800">{sampleCsv}</pre>
			</div>
			<figure>
				<img
					src="/sample-certificate.webp"
					alt="Certificate of Participation for Alex Example at Fall Hackathon, in a double-rule border with two signature lines"
					width="1100"
					height="850"
					loading="lazy"
					class="h-auto w-full border border-gray-200 shadow"
				/>
				<figcaption class="mt-2 text-sm text-gray-600">
					The first row of the example file in the Classic layout. Modern and Award layouts are also included.
				</figcaption>
			</figure>
		</div>

		<div>
			<h2 class="text-2xl font-bold text-gray-900">What sets CertSmith apart</h2>
			<dl class="mt-4 grid gap-x-12 gap-y-6 md:grid-cols-2">
				<div>
					<dt class="font-semibold text-gray-900">Your attendee list stays with you</dt>
					<dd class="mt-1">
						The PDF is built by your browser. CSV files and logos are not uploaded or saved, and reloading the page
						clears them.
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
						Besides the PDF, you can download the <a
							href="https://typst.app"
							target="_blank"
							rel="noopener noreferrer"
							class={linkClass}
						>
							Typst
						</a> source and change the layout yourself.
					</dd>
				</div>
			</dl>
		</div>

		<div>
			<h2 class="text-2xl font-bold text-gray-900">Frequently asked questions</h2>
			<dl class="mt-4 grid gap-x-12 gap-y-6 md:grid-cols-2">
				<div>
					<dt class="font-semibold text-gray-900">Is it free?</dt>
					<dd class="mt-1">
						Yes. There is no account, payment, or watermark, and the
						<a
							href="https://github.com/YoyoJesus/CertSmith"
							target="_blank"
							rel="noopener noreferrer"
							class={linkClass}
						>
							code is open source
						</a>.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">How many certificates can I make at once?</dt>
					<dd class="mt-1">
						Up to {MAX_CSV_ROWS} rows per CSV file, and files up to {maxMegabytes} MB. Split a longer list into several files.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Can I use an Excel or Google Sheets list?</dt>
					<dd class="mt-1">
						Yes, after you save or download it as a CSV. In Excel, choose the CSV UTF-8 format so accented names are
						read correctly.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Do I get a separate PDF for each person?</dt>
					<dd class="mt-1">
						A CSV makes one combined PDF, which is convenient for printing. CertSmith does not split it or email it to
						recipients.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">What does my browser remember?</dt>
					<dd class="mt-1">
						The form, signers, and layout choices are kept in this browser's storage so you can pick up where you left
						off. Clear them with More, then Delete saved data.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Are there limits on names and paper?</dt>
					<dd class="mt-1">
						Certificates are landscape, on US Letter or A4. The included fonts do not cover Chinese, Japanese, or Korean
						characters.
					</dd>
				</div>
			</dl>
		</div>

		<nav aria-label="Related links" class="flex flex-wrap gap-x-6 gap-y-3 border-t border-gray-200 pt-6">
			<a href="/hackathon-certificates" target="_blank" class={linkClass}>
				Hackathon certificates for winners and participants
			</a>
			<a href={TOOLSMITH_URL} target="_blank" rel="noopener noreferrer" class={linkClass}>More free tools</a>
		</nav>
	</div>
</section>
