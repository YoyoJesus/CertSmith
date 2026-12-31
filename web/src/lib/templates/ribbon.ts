import type { CertificateTemplate } from './types';

export const ribbon: CertificateTemplate = {
	id: 'ribbon',
	label: 'Award',
	description: 'Celebratory winner certificate with a ribboned seal, for 1st Place or Best Hack.',
	defaultAccent: 'a3560c',
	fonts: ['Libertinus Serif', 'Lato'],
	source: `
#let certificate(recipient: "", award: "", event: "", date: "", org: "", signers: (), logo: none, accent: rgb("#a3560c")) = {
  let serif = ("Libertinus Serif",)
  let sans = ("Lato", "Libertinus Serif")
  let ink = rgb("#2a2420")
  let muted = rgb("#6b6159")
  let deep = accent.darken(28%)
  set text(font: serif, fill: ink, hyphenate: false)
  set par(justify: false, leading: 0.4em, spacing: 0pt)

  // Shrinks text until it fits one line (or wraps below wrap-at) within limit height; clips as a last resort.
  let fit(body, size, lo, wrap-at, limit, ..style) = layout(area => {
    let make(s) = text(size: s, bottom-edge: "descender", ..style.named(), body)
    let height-at(s) = measure(block(width: area.width, make(s))).height
    let ok(s) = (measure(make(s)).width <= area.width or s <= wrap-at) and height-at(s) <= limit
    let s = size
    while s > lo and not ok(s) { s = s * 0.94 }
    if s < lo { s = lo }
    block(width: 100%, height: calc.min(height-at(s), limit), outset: (top: s * 0.3), clip: true, align(center, make(s)))
  })

  let diamond(d, fill) = box(width: d, height: d, place(center + horizon, rotate(45deg, square(size: d * 0.7071, fill: fill))))

  let divider(w) = box(width: w, height: 8pt, {
    place(left + horizon, line(length: w / 2 - 8pt, stroke: 0.6pt + accent))
    place(right + horizon, line(length: w / 2 - 8pt, stroke: 0.6pt + accent))
    place(center + horizon, diamond(7pt, accent))
  })

  let corner(pos) = place(pos, dx: if pos.x == left { 0.45in } else { -0.45in }, dy: if pos.y == top { 0.45in } else { -0.45in },
    box(width: 0.32in, height: 0.32in, fill: white, stroke: 1.2pt + accent, place(center + horizon, diamond(0.16in, accent))))

  let R = 0.74in
  let tail = 0.48in
  let seal = {
    let n = 28
    let burst = range(2 * n).map(i => {
      let a = i * 180deg / n
      let r = if calc.even(i) { R } else { R * 0.9 }
      (R + r * calc.cos(a), R + r * calc.sin(a))
    })
    let H = 2 * R + tail
    let notch = 0.16 * R
    box(width: 2 * R, height: H, {
      place(top + left, polygon(fill: deep,
        (R - 0.55 * R, R + 0.4 * R), (R - 0.05 * R, R + 0.55 * R),
        (R - 0.3 * R, H), (R - 0.52 * R, H - notch), (R - 0.82 * R, H - 0.02 * R)))
      place(top + left, polygon(fill: deep,
        (R + 0.55 * R, R + 0.4 * R), (R + 0.05 * R, R + 0.55 * R),
        (R + 0.3 * R, H), (R + 0.52 * R, H - notch), (R + 0.82 * R, H - 0.02 * R)))
      place(top + left, polygon(fill: accent, ..burst))
      let ring = 0.8 * R
      place(top + left, dx: R - ring, dy: R - ring, circle(radius: ring, stroke: 0.8pt + white))
      let inner = 0.7 * R
      if logo != none {
        place(top + left, dx: R - inner, dy: R - inner, circle(radius: inner, fill: white, stroke: 0.8pt + deep, inset: 0pt,
          align(center + horizon, image(logo, width: inner * 1.3, height: inner * 1.3, fit: "contain"))))
      } else {
        place(top + left, dx: R - inner, dy: R - inner, circle(radius: inner, fill: deep, stroke: none))
        let star = range(10).map(i => {
          let a = -90deg + i * 36deg
          let r = if calc.even(i) { 0.46 * R } else { 0.19 * R }
          (R + r * calc.cos(a), R + r * calc.sin(a))
        })
        place(top + left, polygon(fill: white, ..star))
      }
    })
  }

  let people = signers.filter(s => s.name != "" or s.title != "")
  let signature(name, title) = align(center, block(width: 2.6in, {
    line(length: 100%, stroke: 0.6pt + ink)
    v(9pt)
    if name != "" { fit(name, 13pt, 8pt, 9pt, 34pt, weight: "bold") }
    if title != "" {
      v(6pt)
      fit(upper(title), 8.5pt, 6.5pt, 7.5pt, 24pt, font: sans, fill: muted, tracking: 0.08em)
    }
  }))

  let date-in-slot = people.len() == 1 and date != ""
  let details = (if date-in-slot { () } else { (date,) }) + (org,)
  let details = details.filter(p => p != "")

  let heading = {
    set align(center)
    if award != "" {
      fit(upper(award), 42pt, 14pt, 24pt, 76pt, fill: accent, weight: "bold", tracking: 0.06em)
      v(20pt)
    }
    if recipient != "" {
      text(font: sans, size: 9.5pt, fill: muted, tracking: 0.28em, upper("Awarded to"))
      v(12pt)
      fit(recipient, 64pt, 18pt, 28pt, 88pt)
      v(16pt)
    }
    if award != "" or recipient != "" { divider(2.4in) }
    if event != "" {
      v(18pt)
      fit(event, 20pt, 10pt, 13pt, 52pt)
    }
    if details.len() > 0 {
      v(12pt)
      fit(upper(details.join("   ·   ")), 10.5pt, 7.5pt, 9pt, 30pt, font: sans, fill: muted, tracking: 0.12em)
    }
  }

  let slot(i) = if people.len() == 2 {
    let p = people.at(i)
    signature(p.name, p.title)
  } else if people.len() == 1 {
    if i == 0 { signature(people.at(0).name, people.at(0).title) } else if date-in-slot { signature(date, "Date") }
  }

  block(width: 100%, height: 100%, {
    place(top + left, dx: 0.45in, dy: 0.45in, rect(width: 100% - 0.9in, height: 100% - 0.9in, stroke: 1.2pt + accent))
    place(top + left, dx: 0.56in, dy: 0.56in, rect(width: 100% - 1.12in, height: 100% - 1.12in, stroke: 0.5pt + accent))
    corner(top + left)
    corner(top + right)
    corner(bottom + left)
    corner(bottom + right)
    place(top + left, dx: 1in, dy: 0.8in, block(width: 100% - 2in, height: 100% - 1.62in, clip: true,
      grid(rows: (1fr, auto), columns: (1fr,), row-gutter: 8pt,
        align(center + horizon, heading),
        grid(columns: (1fr, 2 * R + 0.5in, 1fr), align: center + top,
          pad(top: R, slot(0)), seal, pad(top: R, slot(1))))))
  })
}
`,
};
