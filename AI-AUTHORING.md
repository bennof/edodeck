# Writing an edodeck presentation — guide for AI assistants

Give this file to an AI assistant together with the request, e.g. *"Create a
45-minute lesson on linear functions for grade 8, ending at 09:45."* It
describes everything needed to write a working presentation. Humans: the
full reference is [README.md](README.md).

## What to produce

**One self-contained HTML file.** No build step, no framework, no other
scripts than edodeck and the libraries shipped with it (KaTeX, JSXGraph).
The teacher opens it in a browser and presents it; drawing, inserting blank
slides, the camera, timers and notes are provided by edodeck at runtime —
do not build them.

Write the slide content in the language the user asks for (usually German:
then `<html lang="de">`, which also switches edodeck's buttons to German).

## Skeleton

`EDODECK` stands for the path to edodeck's `dist/` folder as seen from the
HTML file (ask if unknown; in this repository's `src/apps/flow/` it is
`../../../vendor/edodeck/dist`).

```html
<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Lineare Funktionen – Klasse 8</title>
  <link rel="stylesheet" href="EDODECK/edodeck.css">
  <!-- only if the deck has formulas: -->
  <link rel="stylesheet" href="EDODECK/vendor/katex/katex.min.css">
  <!-- only if the deck has plots: -->
  <link rel="stylesheet" href="EDODECK/vendor/jsxgraph/jsxgraph.css">
  <style>
    /* small page-specific styles only, e.g. plot sizes */
    .plot { width: 760px; height: 440px; margin-top: 16px; }
  </style>
</head>
<body>
<div id="viewport">
  <div id="stage">
    <div id="deck" data-storage-key="lin-funktionen-8a" data-end-time="09:45">

      <section class="slide" id="start">
        <h1>Wie verändert sich ein Preis?</h1>
        <p>Lineare Funktionen</p>
      </section>

      <!-- more slides -->

    </div>
  </div>
</div>
<script src="EDODECK/vendor/katex/katex.min.js"></script>        <!-- if formulas -->
<script src="EDODECK/vendor/jsxgraph/jsxgraphcore.js"></script>  <!-- if plots -->
<script src="EDODECK/edodeck.global.js"></script>
<script>
  EdoDeck.init();
  // plot code, if any (see Plots)
</script>
</body>
</html>
```

The structure `#viewport › #stage › #deck › section.slide` is required.
Everything else (menu, progress bar, drawing layer, timers) is generated.

## Hard rules

1. **Every slide has a unique, stable `id`** (lowercase, hyphens: `id="model"`).
   Drawings made in class are saved by slide id.
2. **`data-storage-key` on `#deck`** is unique per lesson (e.g. topic + class).
   Two presentations with the same key share their saved drawings.
3. **The slide is a fixed canvas of 1280×720 px** (default; `class="res-1080p"`
   on `#stage` gives 1920×1080). Content must fit without scrolling:
   a heading plus at most ~6 short bullet points, or one plot, or one video.
   Split long content into several slides rather than shrinking it.
4. **Attribute values are HTML:** inside `data-tex` and `data-notes`, write
   `&quot;` for `"`, `&amp;` for `&`, `&lt;` for `<`. Backslashes need no escaping.
5. **Never invent YouTube IDs, URLs or images.** Use only IDs the user gave
   you or that you verified; otherwise leave a clearly marked placeholder
   (`data-yt="TODO-VIDEO-ID"`) and say so.
6. Only the files listed in the skeleton. No CDN links, no fonts from the web,
   no other libraries.

## Slide attributes

On `<section class="slide">`:

| Attribute | Effect |
|---|---|
| `data-notes="…"` | Speaker notes for the teacher (key N or the menu). Use them: what to say, ask or watch for. |
| `data-remaining-time="10min"` | Starts a timed lesson phase this long before the end time (see Timing). |
| `data-countdown="10"` | Large countdown in seconds, then goes to the next slide (e.g. "get ready" before the start). |
| `data-duration="4000"` | Auto-advance after this many milliseconds. Rarely useful in class. |
| `data-transition="fade\|zoom\|rise\|none"` | How the slide appears. Default is fine; don't vary it without reason. |
| `data-bg="accent\|warn"` | Tinted background, e.g. for a task or a warning. |
| `class="bg-cover bg-dim" style="--bg-src:url('bild.jpg')"` | Background image (only images the user provides). |

## Step-by-step reveal

`data-reveal="sequence"` on a container reveals its direct children one at
a time with *Next*:

```html
<ul data-reveal="sequence">
  <li>Grundpreis: 4 €</li>
  <li>Preis pro Kilometer: 2 €</li>
  <li class="highlight-accent">Gesamtpreis?</li>
</ul>
```

Effects as a class on a child: `fade-up`, `fade-down`, `fade-left`,
`fade-right`, `grow`, `shrink`, `fade-out`, `strike`, `highlight-accent`,
`highlight-success`, `highlight-error`, `fade-in-then-out`,
`fade-in-then-semi-out`. `data-order="n"` changes the order.

Use reveals for questions before answers and for building an argument —
not for every list.

## Formulas (KaTeX)

Each `data-tex` element is rendered as a **display formula** (own line,
centred). There is no inline math: put formulas on their own line, or write
simple expressions as plain text (`f(x) = 2x + 4`).

```html
<div data-tex="x_{1,2} = -\frac{p}{2} \pm \sqrt{\left(\frac{p}{2}\right)^2 - q}"></div>
<li data-tex="f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}"></li>
```

Include the KaTeX lines of the skeleton only when the deck has `data-tex`.

## Plots (JSXGraph)

A plot is a `div` with an `id` and the class `jxgbox` plus a size, and a few
lines of JavaScript after `EdoDeck.init()`. Use this helper and one call per
plot:

```html
<section class="slide" id="graph" data-notes="Regler ziehen lassen: Was ändert m, was b?">
  <h1>Der Graph des Fahrpreises</h1>
  <div id="taxi-plot" class="jxgbox plot"></div>
</section>
```

```js
function plot(id, boundingbox, build) {
  if (!window.JXG || !document.getElementById(id)) return;
  build(JXG.JSXGraph.initBoard(id, { boundingbox, axis: true, showCopyright: false, showNavigation: false }));
}
const num = (v, digits = 1) => v.toFixed(digits).replace('.', ',');  // German decimal comma

plot('taxi-plot', [-1, 32, 12, -3], (board) => {   // [xmin, ymax, xmax, ymin]
  const m = board.create('slider', [[0.5, 29], [4.5, 29], [0, 2, 4]], { name: 'm', snapWidth: 0.1 });
  const b = board.create('slider', [[0.5, 26], [4.5, 26], [0, 4, 10]], { name: 'b', snapWidth: 0.5 });
  board.create('functiongraph', [(x) => m.Value() * x + b.Value(), 0, 12], { strokeWidth: 3 });
  board.create('text', [6.5, 28, () => `f(x) = ${num(m.Value())}·x + ${num(b.Value())}`], { fontSize: 20 });
});
```

Useful elements: `slider`, `functiongraph`, `point` (fixed or draggable),
`glider` (a point on a graph), `tangent`, `riemannsum`, `integral`, `line`,
`segment`, `polygon`, `text`. Keep sliders and texts inside the bounding
box and away from the graph. Size 760×440 fits next to a heading.

## Videos (YouTube)

```html
<div class="yt-embed" data-yt="VIDEO_ID" data-yt-mode="click"></div>  <!-- tap: plays in fullscreen -->
<div class="yt-embed" data-yt="VIDEO_ID" data-yt-mode="auto"></div>   <!-- plays muted in the slide -->
```

One video per slide. See rule 5 about IDs. In print, a QR code replaces it.

## Timing the lesson

- `data-end-time="09:45"` on `#deck`: the end of the lesson (ask for it, or leave it out).
- `data-remaining-time` on the **last phases only**, counted back from the end:
  e.g. `10min` on the summary slide and `5min` on the final reflection.
  The teacher sees a timer that follows the clock; the progress bar warns
  when these phases are in danger. Earlier slides have no time.
- The teacher arms the timer in the menu; don't add `data-timer="armed"`
  unless asked.

## A good lesson structure

A proven sequence (adapt to the request; ids in brackets):

1. **Arrival** (`prepare`) — title only, while the class settles; optionally
   a slide with `data-countdown="10"` to start.
2. **Entry** (`welcome`) — a question or situation from everyday life.
3. **Model / input** (`model`) — the key idea, revealed step by step,
   formula with `data-tex`.
4. **Develop together** (`develop`) — an almost empty slide: the class works
   it out, the teacher draws on it. Give a guiding question, no answer.
5. **Try and compare** (`try`) — a task with reveals for the sub-questions.
6. **Secure** (`secure`, `data-remaining-time="10min"`) — what was learned.
7. **Stand-up** (`standup`, `data-remaining-time="5min"`) — each student:
   what can I explain now, where am I stuck, my next step.

Leave room for the class: slides that pose questions and stay open for
drawing are better than slides full of finished text. Put what the teacher
should say or ask into `data-notes`, not onto the slide.

A complete example lesson is `src/apps/flow/index.html` in this repository.

## Checklist before answering

- [ ] Required structure, `lang`, `<title>`, unique `data-storage-key`.
- [ ] Every slide has a unique `id`; no slide overflows 1280×720.
- [ ] KaTeX / JSXGraph included only if used; scripts in the order of the skeleton.
- [ ] Every plot `id` exists exactly once and has a size.
- [ ] No invented video IDs, URLs or images.
- [ ] Notes for the teacher where they help.
- [ ] Timed phases only at the end, with `data-end-time` on `#deck`.
