import type { CertificateTemplate } from './types';

export const classic: CertificateTemplate = {
	id: 'classic',
	label: 'Classic',
	description: 'A formal serif certificate with a double-rule border, ready for an office printer.',
	defaultAccent: '1f2d5c',
	fonts: ['Libertinus Serif'],
	source: `
#let classic-fit(body, size: 12pt, min: 8pt, width: 100%, max-height: none, style: (:)) = {
  let natural = measure(text(size: size, ..style, body)).width
  let scaled = if natural > width { calc.max(min, size * (width / natural)) } else { size }
  let shown = block(width: width, breakable: false, align(center, text(size: scaled, ..style, body)))
  if max-height != none and measure(shown).height > max-height {
    align(center, block(width: width, height: max-height, clip: true, breakable: false, shown))
  } else {
    align(center, shown)
  }
}

#let certificate(recipient: "", award: "", event: "", date: "", org: "", signers: (), logo: none, accent: rgb("#1f2d5c")) = {
  set text(font: "Libertinus Serif", fill: rgb("#1c1c1c"), hyphenate: false)
  set par(leading: 0.45em, justify: false, spacing: 0pt)
  layout(page => {
    let w = page.width
    let ph = page.height
    let edge = 0.45in
    let gap = 0.09in
    place(top + left, dx: edge, dy: edge, rect(width: w - 2 * edge, height: ph - 2 * edge, stroke: 2.6pt + accent))
    place(top + left, dx: edge + gap, dy: edge + gap, rect(width: w - 2 * (edge + gap), height: ph - 2 * (edge + gap), stroke: 0.7pt + accent))
    for (x, y) in ((0, 0), (1, 0), (0, 1), (1, 1)) {
      let d = edge + gap + 0.14in
      place(top + left, dx: (if x == 0 { d } else { w - d }) - 3pt, dy: (if y == 0 { d } else { ph - d }) - 3pt,
        rotate(45deg, square(size: 6pt, fill: accent)))
    }

    let pad = edge + gap + 0.45in
    let cw = w - 2 * pad
    let ch = ph - 2 * pad
    let tw = cw * 0.86
    let ornament = box(width: 1.6in, {
      box(width: 1fr, line(length: 100%, stroke: 0.6pt + accent))
      h(5pt)
      box(baseline: -1.5pt, rotate(45deg, square(size: 4pt, fill: accent)))
      h(5pt)
      box(width: 1fr, line(length: 100%, stroke: 0.6pt + accent))
    })

    let header = {
      if logo != none {
        align(center, image(logo, height: ch * 0.13, fit: "contain"))
        v(ch * 0.035)
      }
      if award != "" {
        classic-fit(upper(award), size: 30pt, min: 13pt, width: tw, max-height: ch * 0.17,
          style: (fill: accent, tracking: 0.12em, weight: "semibold"))
        v(ch * 0.025)
      }
      align(center, ornament)
    }

    let middle = {
      align(center, text(size: 13pt, style: "italic", fill: rgb("#555555"), "This certificate is proudly presented to"))
      v(ch * 0.035)
      if recipient != "" {
        classic-fit(recipient, size: 50pt, min: 20pt, width: tw, max-height: ch * 0.24, style: (style: "italic"))
      } else {
        align(center, box(width: tw * 0.6, height: 44pt, align(bottom, line(length: 100%, stroke: 0.5pt + rgb("#888888")))))
      }
      v(ch * 0.055)
      if event != "" {
        classic-fit("for " + event, size: 16pt, min: 10pt, width: tw, max-height: ch * 0.12)
        v(ch * 0.03)
      }
      let meta = (date, org).filter(s => s != "")
      if meta.len() > 0 {
        classic-fit(meta.join("  ·  "), size: 12.5pt, min: 9pt, width: tw, max-height: ch * 0.09,
          style: (fill: rgb("#444444"), tracking: 0.03em))
      }
    }

    let footer = if signers.len() > 0 {
      let shown = signers.slice(0, calc.min(signers.len(), 2))
      let sw = calc.min(2.7in, cw * 0.34)
      let sig(s) = box(width: sw, {
        v(0.42in)
        line(length: 100%, stroke: 0.7pt + rgb("#333333"))
        v(7pt)
        if s.at("name", default: "") != "" {
          classic-fit(s.name, size: 12pt, min: 8pt, width: sw, max-height: 30pt)
        }
        if s.at("title", default: "") != "" {
          v(5pt)
          classic-fit(s.title, size: 10pt, min: 7.5pt, width: sw, max-height: 26pt,
            style: (style: "italic", fill: rgb("#555555")))
        }
      })
      if shown.len() == 1 {
        align(center, sig(shown.at(0)))
      } else {
        grid(columns: (1fr, 1fr), align(center, sig(shown.at(0))), align(center, sig(shown.at(1))))
      }
    }

    // Accents and descenders extend past the measured text, so the clip area needs an outset.
    place(top + left, dx: pad, dy: pad, block(width: cw, height: ch, outset: 0.15in, clip: true, breakable: false,
      grid(columns: (100%,), rows: (auto, 1fr, auto), header, align(center + horizon, middle), footer)))
  })
}
`,
};
