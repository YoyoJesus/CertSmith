<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
	import { parseCsv } from '$lib/csv';
	import exampleCsv from '../../../static/hackathon-certificates.csv?raw';
	import { TOOLSMITH_URL } from '$lib/site';

	const example = parseCsv(exampleCsv);
	const linkClass = 'text-blue-700 underline underline-offset-2 hover:text-blue-900';
</script>

<Seo
	title="Hackathon Certificates for Winners and Participants | CertSmith"
	description="Set up one CSV for hackathon winners, sponsor prizes, and participants, then turn it into printable certificates. Includes an example file to download."
	path="/hackathon-certificates"
/>

<header class="border-b border-gray-200 bg-white">
	<div class="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
		<a href="/" class="text-xl font-bold text-gray-900">CertSmith</a>
		<a href="/" class="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700">
			Open the certificate maker
		</a>
	</div>
</header>

<main class="min-h-screen bg-white text-gray-700">
	<div class="mx-auto flex max-w-4xl flex-col gap-10 px-4 py-10 sm:px-6">
		<div>
			<h1 class="text-3xl font-bold text-gray-900">Hackathon certificates for winners and participants</h1>
			<p class="mt-4 text-lg">
				A hackathon list is messier than most: teams share a prize, sponsors give their own awards, and winners are not
				known until the last hour. Here is a way to set up the file so CertSmith can handle all of it.
			</p>
		</div>

		<section aria-labelledby="file">
			<h2 id="file" class="text-2xl font-bold text-gray-900">Set up the file</h2>
			<div class="mt-4 overflow-x-auto rounded-lg border border-gray-200">
				<table class="w-full border-collapse text-left text-sm">
					<caption class="sr-only">Example hackathon CSV file</caption>
					<thead class="bg-gray-50 text-gray-900">
						<tr>
							{#each example.headers as header (header)}
								<th scope="col" class="px-3 py-2 font-medium whitespace-nowrap">{header}</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each example.rows as row, i (i)}
							<tr class="border-t border-gray-200">
								{#each row as cell, j (j)}
									<td class="px-3 py-2 whitespace-nowrap">{cell}</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="mt-3">
				<!-- Vercel names downloads after the served file, which overrides the download attribute. -->
				<a href="/hackathon-certificates.csv" download class="font-medium {linkClass}"> Download this example CSV </a>
			</p>
			<dl class="mt-6 space-y-5">
				<div>
					<dt class="font-semibold text-gray-900">Give each teammate a row</dt>
					<dd class="mt-1">
						Every row makes one certificate, so a team of four needs four rows with the same award. The Team column here
						is only for sorting your list, because CertSmith has no team field. To print the team name, put it in the
						award, such as "1st Place: Team Lantern".
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Leave the award blank for participants</dt>
					<dd class="mt-1">
						In the Certificate tab, type "Certificate of Participation" as the award. Rows with a blank award use it. A
						notice lists those rows, and it does not stop the download.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Name the sponsor on sponsor prizes</dt>
					<dd class="mt-1">
						Put the sponsor in the Organization column for its winners. Blank rows use the organization from the form.
						The logo and signers are the same on every certificate in a file.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Join first and last names</dt>
					<dd class="mt-1">
						Some registration exports split names into two columns, and CertSmith reads the recipient from one. If the
						names are in columns A and B, fill a new Name column with
						<code class="rounded bg-gray-100 px-1 py-0.5 text-sm text-gray-900">=A2&amp;" "&amp;B2</code> before you save
						the CSV.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Remove no-shows</dt>
					<dd class="mt-1">
						Everyone in the file gets a certificate, so filter the registration list down to people who checked in.
					</dd>
				</div>
			</dl>
		</section>

		<section aria-labelledby="day">
			<h2 id="day" class="text-2xl font-bold text-gray-900">Get ready before judging ends</h2>
			<div class="mt-4 grid gap-8 md:grid-cols-2">
				<ol class="list-decimal space-y-3 pl-5">
					<li>
						Make a participant file once check-in closes, and print it while teams are still building. The Classic or
						Modern layout suits these.
					</li>
					<li>
						Keep a second file for winners. When results are final, fill in the names and switch to the Award layout.
						One layout applies to the whole file, so two files also let the winners look different.
					</li>
					<li>
						Print in landscape at 100% scale, or "Actual size". The layouts stay at least 0.45 inches from the paper
						edge.
					</li>
					<li>Sign by hand. Each signer you add gets a blank line above their name.</li>
				</ol>
				<figure>
					<img
						src="/hackathon-winner-certificate.webp"
						alt="1st Place certificate for Jordan Rivera at Fall Hackathon, with a ribboned seal between two signature lines"
						width="1100"
						height="850"
						class="h-auto w-full border border-gray-200 shadow"
					/>
					<figcaption class="mt-2 text-sm text-gray-600">A winner certificate in the Award layout.</figcaption>
				</figure>
			</div>
		</section>

		<section aria-labelledby="privacy">
			<h2 id="privacy" class="text-2xl font-bold text-gray-900">Registration data stays in your browser</h2>
			<p class="mt-4">
				CertSmith reads the CSV in your browser and does not upload or save it. Extra columns are ignored, but it is
				still a good habit to delete emails and phone numbers from the file before you share it with other organizers.
			</p>
		</section>

		<p class="border-t border-gray-200 pt-6">
			<a href="/" class="font-medium {linkClass}">Open the certificate maker</a>, or see
			<a href={TOOLSMITH_URL} class="font-medium {linkClass}">more free tools</a> from Toolsmith.
		</p>
	</div>
</main>
