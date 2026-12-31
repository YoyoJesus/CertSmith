import type { CertificateTemplate } from './types';

export const modern: CertificateTemplate = {
	id: 'modern',
	label: 'Modern',
	description: 'Left-aligned sans layout with an accent bar, suited to hackathons and tech clubs.',
	defaultAccent: '0f766e',
	fonts: ['Lato'],
	source: `
#let certificate(recipient: "", award: "", event: "", date: "", org: "", signers: (), logo: none, accent: rgb("#0f766e")) = layout(size => {
  set text(font: ("Lato", "Libertinus Serif"), fill: rgb("#1f2937"))
  set par(leading: 0.45em, justify: false)

  let edge = 0.5in
  let bar-w = 0.2in
  let x0 = edge + bar-w + calc.max(0.6in, size.width * 0.07)
  let pad-r = edge + 0.35in
  let y0 = edge + 0.35in
  let pad-b = edge + 0.3in
  let w = size.width - x0 - pad-r
  let avail-h = size.height - y0 - pad-b
  let muted = rgb("#6b7280")

  set block(spacing: 0pt)
  let ink = rgb("#111827")

  place(top + left, dx: edge, dy: edge, rect(width: bar-w, height: size.height - 2 * edge, fill: accent))

  let header = if logo != none {
    block(height: 0.75in, image(logo, height: 0.75in, width: auto, fit: "contain"))
  }

  let signer-block = if signers.len() > 0 {
    let col = calc.min(3.2in, (w - 0.5in) / 2)
    grid(
      columns: signers.map(_ => col),
      column-gutter: 0.5in,
      ..signers.map(s => block(width: col, {
        line(length: 100%, stroke: 0.75pt + rgb("#9ca3af"))
        v(9pt)
        if s.name != "" {
          block(height: 14pt, outset: (top: 4pt), clip: true, text(size: 11pt, weight: "bold", fill: ink, s.name))
        }
        if s.title != "" {
          v(4pt)
          block(height: 12pt, outset: (top: 3pt), clip: true, text(size: 9pt, fill: muted, s.title))
        }
      })),
    )
  }

  let gutter = 0.3in
  let room = avail-h
  if header != none { room -= measure(block(width: w, header)).height + gutter }
  if signer-block != none { room -= measure(block(width: w, signer-block)).height + gutter }

  let meta = (date, org).filter(p => p != "")
  let main-block(name-size, label-size, event-size, meta-size) = {
    if award != "" {
      block(width: w, text(size: label-size, weight: "bold", fill: accent, tracking: 0.18em, upper(award)))
      v(name-size * 0.45)
    }
    if recipient != "" {
      block(width: w, text(size: name-size, weight: "bold", fill: ink, tracking: -0.01em, recipient))
    }
    if event != "" {
      v(name-size * 0.55)
      block(width: 1.1in, line(length: 100%, stroke: 2pt + accent))
      v(event-size * 1.1)
      block(width: w * 0.9, text(size: event-size, fill: ink, event))
    }
    if meta.len() > 0 {
      v(meta-size * 1.1)
      block(width: w * 0.9, text(size: meta-size, fill: muted, meta.join([#h(0.6em)|#h(0.6em)])))
    }
  }

  // Shrink everything together until the main block fits and the name takes at most two lines.
  let steps = (
    (60pt, 12pt, 18pt, 12pt),
    (52pt, 12pt, 17pt, 12pt),
    (44pt, 11pt, 16pt, 11pt),
    (38pt, 11pt, 15pt, 11pt),
    (32pt, 10pt, 14pt, 10pt),
    (27pt, 10pt, 13pt, 10pt),
    (23pt, 9pt, 12pt, 9pt),
    (20pt, 9pt, 11pt, 9pt),
    (17pt, 8pt, 10pt, 8pt),
  )
  let chosen = steps.last()
  for st in steps {
    let name-h = measure(block(width: w, text(size: st.at(0), weight: "bold", recipient))).height
    if name-h <= st.at(0) * 2.6 and measure(block(width: w, main-block(..st))).height <= room {
      chosen = st
      break
    }
  }

  place(top + left, dx: x0, dy: y0, block(width: w, height: avail-h, clip: true, {
    if header != none {
      header
      v(gutter)
    }
    block(width: w, height: calc.max(room, 0pt), clip: true, align(horizon, main-block(..chosen)))
    if signer-block != none {
      v(gutter)
      signer-block
    }
  }))
})
`,
};
