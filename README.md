# burlak

[![npm](https://img.shields.io/npm/v/burlak)](https://www.npmjs.com/package/burlak)
[![gzip size](https://img.shields.io/bundlejs/size/burlak)](https://bundlejs.com/?q=burlak)
[![license](https://img.shields.io/npm/l/burlak)](https://www.npmjs.com/package/burlak)

Canvas charts and browser helpers: dates, cookies, URLs, requests, events. Zero dependencies,
about 14 kB gzipped for everything.

**[Live demo](https://eburlak.github.io/burlak/)** - the charts and the calendar with controls, code examples for everything.

[![burlak demo](https://raw.githubusercontent.com/eburlak/burlak/master/assets/preview.png)](https://eburlak.github.io/burlak/)

- [Install](#install)
- [Charts](#charts): [Combo](#chartcombo), [Donut and Pie](#chartdonut-and-chartpie), [Radar](#chartradar), [Funnel](#chartfunnel), [shared settings](#shared-settings), [methods](#methods), [hover](#hover), [recipes](#recipes), [React](#react)
- [Utilities](#utilities): [Date](#date), [Money](#money), [Random](#random), [Text](#text), [Map](#map), [DOM](#dom), [Cookie](#cookie), [Url](#url), [Detection](#detection), [Emitter](#emitter), [Request](#request), [InView](#inview), [AjaxNavigation](#ajaxnavigation)
- [Known limitations](#known-limitations)
- [Development](#development): [structure](#structure), [adding a chart](#adding-a-chart), [adding a utility](#adding-a-utility), [release](#release)

## Install

```sh
npm install burlak
```

```js
import * as Burlak from 'burlak';

Burlak.Money.format(1234567); // '1 234 567'
```

Named imports work too. `Date`, `Map` and `Text` would shadow the built-in globals, so rename them:

```js
import { Chart, Date as BurlakDate } from 'burlak';
```

To load one helper without the rest of the bundle, import it by its path:

```js
import { scramble } from 'burlak/Text/scramble';
import { format } from 'burlak/Money/format';
import { MILLESECONDS } from 'burlak/Date/constants';
```

A whole module works as well: `burlak/Text`, `burlak/Date`, `burlak/Chart`. `Emitter`, `Request`, `InView`
and `AjaxNavigation` are default exports:

```js
import Emitter from 'burlak/Emitter';
```

These paths need a bundler that supports `exports` in `package.json`, for example webpack 5 or Vite.

The package is for the browser only: the full bundle and `burlak/Chart` touch `CanvasRenderingContext2D` on import. With server
rendering load it on the client, for example with `await import('burlak')` inside an effect.
Type declarations are not included yet.

## Charts

```html
<canvas id="chart" style="width: 100%; height: 320px"></canvas>
```

```js
import { Chart } from 'burlak';

const chart = new Chart.Donut({
  element: document.querySelector('#chart'),
  data: [
    { label: 'Search', value: 38, color: '#3b82f6' },
    { label: 'Direct', value: 24, color: '#0ea371' },
  ],
  settings: { data: { styles: { width: 60 } } },
});
```

| Option | Purpose |
| --- | --- |
| `element` | the `<canvas>`; its size comes from CSS, the pixel ratio and window resize are handled |
| `data` | depends on the chart, see below |
| `settings` | any subset, merged deeply with the defaults |
| `onHover` | called when the hovered items change, see [Hover](#hover) |

Colors in `data` are hex strings (`#rrggbb`); a missing color is random.

### Chart.Combo

Bars, lines and dots on the same axes.

```js
new Chart.Combo({
  element,
  data: {
    labels: ['Jan', 'Feb', 'Mar'],
    datasets: [
      { name: 'Income', type: 'bar', values: [42, 48, 39], color: '#3b82f6' },
      { name: 'Profit', type: 'line', smooth: true, values: [24, 27, 22] },
      { name: 'Forecast', type: 'dot', values: [30, 34, 36] },
    ],
  },
});
```

| Setting | Default | Purpose |
| --- | --- | --- |
| `offset.top` / `right` / `bottom` / `left` | `20` / `20` / `40` / `60` | space around the grid |
| `grid.enabled` | `true` | frame and grid lines |
| `grid.offset.*` | `20` | space between the frame and the data |
| `grid.styles` | `{ background: '', borderColor: '#2b2a49', borderRadius: 0, borderWidth: 2 }` | also `dash: [4, 4]` for dashed lines |
| `grid.horizontal` / `grid.vertical` | `{ enabled: true, step: 3 }` / `{ enabled: true, step: 4 }` | number of lines; with `type: 'px'` the step is in pixels; own `styles` are allowed |
| `labels.enabled`, `labels.styles` | `true`, `{ color: '#fff', fontSize: 12 }` | captions under the grid |
| `values.enabled`, `values.styles` | `true`, `{ color: '#fff', fontSize: 12 }` | scale on the left |
| `values.count`, `values.digits` | `10`, `2` | number of marks and decimals in them |
| `data.enabled`, `data.digits` | `true`, `2` | draw datasets; decimals in the tooltip |
| `data.initialValue` | - | a value the scale always includes; `0` when there are bars |
| `data.line.styles.lineWidth` | `2` | line width |
| `data.line.progress` | `1` | share of the line drawn from the left, from `0` to `1` |
| `data.line.area` | `{ enabled: true, opacity: 0.25 }` | fading fill under a line |
| `data.line.glow` | `{ enabled: true, blur: 12 }` | glow of a line |
| `data.line.dots` | `{ enabled: true, hollow: true, width: 4, hover: { enabled: true, width: 3 } }` | points on lines; `width` and `hover` also apply to `dot` datasets |
| `data.column` | `{ enabled: true, opacity: 0.08 }` | highlight of the column under the cursor, in the color of the labels |
| `data.bar.offset` | `10` | gap between groups of bars |
| `data.bar.radius` | `0` | rounding of the free end of a bar |
| `data.bar.gradient` | `{ enabled: true, opacity: 0.35 }` | bars fade to this opacity at the base |
| `data.bar.hover` | `{ enabled: true, value: 50 }` | how much a bar brightens |

### Chart.Donut and Chart.Pie

Both take an array of `{ label, value, color? }`. Values that are not above zero are skipped.

Donut with the total in the center:

```js
const data = [
  { label: 'Search', value: 380, color: '#3b82f6' },
  { label: 'Direct', value: 240, color: '#8b5cf6' },
  { label: 'Social', value: 160, color: '#22d3ee' },
];

const total = data.reduce((sum, { value }) => sum + value, 0);

new Chart.Donut({
  element: document.querySelector('canvas'),
  data,
  settings: {
    data: { volumed: false, styles: { width: 40 } },
    texts: { center: { enabled: true, value: String(total) } },
  },
});
```

Pie with percents:

```js
new Chart.Pie({
  element: document.querySelector('canvas'),
  data: [
    { label: 'Desktop', value: 58, color: '#3b82f6' },
    { label: 'Mobile', value: 36, color: '#8b5cf6' },
    { label: 'Tablet', value: 6, color: '#22d3ee' },
  ],
  settings: {
    data: { volumed: false },
    texts: { slicePercent: { enabled: true, styles: { fontSize: 14 } } },
  },
});
```

| Setting | Default | Purpose |
| --- | --- | --- |
| `offset.*` | `30` | space around the chart |
| `data.volumed` | `true` | darker inner ring |
| `data.styles.width` | `80` | ring width, Donut only |
| `data.hover.value` | `20` | how much a slice grows and brightens |
| `texts.center` | `{ enabled: false, value: '100%', styles: { color: '#ffffff', fontSize: 30 } }` | caption in the middle |
| `texts.slicePercent` | `{ enabled: false, styles: { color: '#ffffff', fontSize: 10 } }` | share of each slice |

### Chart.Radar

```js
new Chart.Radar({
  element,
  data: {
    labels: ['Speed', 'Range', 'Comfort'],
    datasets: [
      { name: 'Model A', values: [8, 6, 7], color: '#3b82f6' },
      { name: 'Model B', values: [5, 9, 6], color: '#0ea371' },
    ],
  },
});
```

| Setting | Default | Purpose |
| --- | --- | --- |
| `offset.*` | `40` | space around the chart, labels included |
| `scheme.count` | `4` | number of rings |
| `scheme.styles` | `{ width: 2, color: '#2b2a49' }` | rings and axes |
| `labels` | `{ enabled: true, offset: 15, styles: { fontSize: 14, color: '#ffffff' } }` | axis names |
| `data.line.styles.width` | `2` | outline width |
| `data.dots` | `{ enabled: true, styles: { width: 3, hover: { width: 5 } } }` | points |

### Chart.Funnel

Takes an array of `{ label, value, color? }`, drawn from left to right. The height of a step is its
value, the percent is its share of the first step. The tooltip adds the share of the previous one.

```js
new Chart.Funnel({
  element,
  data: [
    { label: 'Visits', value: 5200, color: '#3b82f6' },
    { label: 'Sign-ups', value: 3740, color: '#6366f1' },
    { label: 'Purchases', value: 1480, color: '#8b5cf6' },
  ],
  settings: { area: { shadow: { count: 1 } } },
});
```

| Setting | Default | Purpose |
| --- | --- | --- |
| `offset.*` | `30` | space around the chart |
| `padding` | `{ top: 12, right: 6, bottom: 12, left: 12 }` | space inside each step; left and right take at most 10% of its width |
| `area.gradient` | `true` | blend neighbouring colors, otherwise each step is solid |
| `area.smooth` | `true` | curves between steps, otherwise straight lines |
| `area.shadow.enabled`, `area.shadow.count` | `true`, `2` | translucent layers around the shape |
| `area.shadow.size`, `area.shadow.opacity` | `16`, `0.28` | how much each layer is larger, % of the step height; opacity of the nearest layer |
| `label.enabled`, `value.enabled`, `percent.enabled` | `true` | texts of each step |
| `label.styles` | `{ fontSize: 13, color: '#a1a1aa' }` | text above the value |
| `value.styles` | `{ fontSize: 22, color: '#fff' }` | set a dark color on a light background |
| `percent.styles` | `{ fontSize: 13, color: '#fff' }` | text on the shape |
| `divider.enabled`, `divider.styles` | `true`, `{ width: 1, color: '#3f3f46' }` | lines between steps |
| `hover.enabled`, `hover.value` | `true`, `15` | how much a step brightens |

### Shared settings

| Setting | Default | Purpose |
| --- | --- | --- |
| `animated` | `true` | entrance and hover animation |
| `replay.enabled` | `false` | play the entrance again each time the chart comes back into the viewport |
| `view.styles.background` | `'#202020'` | canvas background |
| `data.hover.enabled` | `true` | reaction to the cursor |
| `tooltip.enabled` | `true` | tooltip near the cursor |
| `tooltip.styles` | `{ color: '#ffffff', background: '#111114', borderColor: '#36363d', borderWidth: 1, borderRadius: 6, fontSize: 12, padding: { top: 10, right: 10, bottom: 10, left: 10 } }` | `color` must be hex |

### Methods

| Method | Purpose |
| --- | --- |
| `setData(data)` / `getData()` | replace the data and redraw; read the prepared data |
| `setSettings(settings)` / `getSettings()` | merge into the current settings and redraw; read them |
| `destroy()` | remove the listeners, timers and observers and clear the canvas |

Switching a theme is one call:

```js
chart.setSettings({ view: { styles: { background: '#ffffff' } } });
```

### Hover

```js
new Chart.Combo({
  element,
  data,
  onHover: (hover) => {
    caption.textContent = hover ? `${hover.label}: ${hover.items[0].value}` : '';
  },
});
```

`hover` is `{ index, label, items }`, or `null` when nothing is hovered any more. `items` are the hovered
values with everything the chart knows about them: `value`, `color`, `index`, `name` in Combo and Radar,
`percent` in Donut and Pie, your own extra fields in Donut, Pie and Funnel. It works with the tooltip turned off as well.

### Recipes

Live data - keep the array and pass it again:

```js
const values = [42, 48, 39, 56, 61, 58];

const getData = () => ({
  labels: values.map((_, index) => String(index + 1)),
  datasets: [
    { name: 'Load', type: 'line', smooth: true, color: '#22d3ee', values },
  ],
});

const chart = new Chart.Combo({
  element: document.querySelector('canvas'),
  data: getData(),
});

setInterval(() => {
  values.push(Math.round(Math.random() * 100));
  values.shift();
  chart.setData(getData());
}, 1000);
```

Sparkline - a line without axes:

```js
new Chart.Combo({
  element: document.querySelector('canvas'),
  data: {
    labels: [],
    datasets: [
      {
        name: 'Visits',
        type: 'line',
        smooth: true,
        color: '#3b82f6',
        values: [12, 18, 9, 24, 21, 32],
      },
    ],
  },
  settings: {
    offset: { top: 0, right: 0, bottom: 0, left: 0 },
    grid: { enabled: false },
    labels: { enabled: false },
    values: { enabled: false },
    data: { line: { dots: { enabled: false } } },
  },
});
```

Follow the system theme:

```js
const darkTheme = window.matchMedia('(prefers-color-scheme: dark)');
const getTheme = () => ({
  view: { styles: { background: darkTheme.matches ? '#0d0d0f' : '#ffffff' } },
  labels: { styles: { color: darkTheme.matches ? '#ffffff' : '#18181b' } },
});

const chart = new Chart.Combo({ element, data, settings: getTheme() });

darkTheme.addEventListener('change', () => chart.setSettings(getTheme()));
```

Respect reduced motion and replay the entrance on scroll:

```js
new Chart.Pie({
  element,
  data,
  settings: {
    animated: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    replay: { enabled: true },
  },
});
```

### React

A chart lives outside React: create it once, then pass new data to `setData`.

```jsx
const Donut = ({ data }) => {
  const canvasRef = React.useRef(null);
  const chartRef = React.useRef(null);

  React.useEffect(() => {
    if (chartRef.current) {
      chartRef.current.setData(data);
    } else {
      chartRef.current = new Chart.Donut({ element: canvasRef.current, data });
    }
  }, [data]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: 320 }} />;
};
```

## Utilities

### Date

| Function | Result |
| --- | --- |
| `getMonth({ year, month, weekStartFromSunday })` | days of a month padded to whole weeks; the current month and a Monday start by default, `month` counts from 0 |
| `format(date, template)` | tokens `{{yyyy}}`, `{{mm}}`, `{{dd}}`, `{{hh}}`, `{{ii}}`, `{{ss}}`; a bare `mm` is replaced as well |
| `getDifference(start, end = new Date())` | the whole distance in each unit: `{ seconds, minutes, hours, days, months, years }`; `null` without a start |
| `MILLESECONDS` | milliseconds in each unit, a month is 30 days and a year is 365 |

```js
// January 2026, months count from 0
const days = Burlak.Date.getMonth({ year: 2026, month: 0 });

days.length; // 35, five full weeks from Monday to Sunday

// December 29, fills the start of the first week
days[0]; // { day: 29, month: 11, year: 2025, previous: true }

// January 1, the month itself
days[3]; // { day: 1, month: 0, year: 2026, current: true }

// February 1, fills the end of the last week
days[34]; // { day: 1, month: 1, year: 2026, next: true }

// today, or undefined when it is not in the list
days.find((day) => day.today);

Burlak.Date.format(new Date(2026, 0, 5), '{{dd}}.{{mm}}.{{yyyy}}'); // '05.01.2026'

Burlak.Date.getDifference(new Date(2026, 0, 1), new Date(2026, 0, 3)).days; // 2
```

A calendar in a few lines:

```js
const calendar = document.querySelector('.calendar');

calendar.style.display = 'grid';
calendar.style.gridTemplateColumns = 'repeat(7, 1fr)';

calendar.replaceChildren(
  ...Burlak.Date.getMonth().map(({ day, current, today }) => {
    const cell = document.createElement('span');

    cell.textContent = day;
    cell.classList.toggle('is-outside', !current);
    cell.classList.toggle('is-today', Boolean(today));

    return cell;
  })
);
```

### Money

`format(value, delimiter = ' ')` splits the integer part into thousands.

```js
Burlak.Money.format('1234567.89'); // '1 234 567.89'
Burlak.Money.format(1234567, ','); // '1,234,567'
Burlak.Money.format(''); // '0'
```

### Random

```js
Burlak.Random.range(1, 100); // an integer, both ends included
Burlak.Random.uid(4); // four hexadecimal parts joined with '-'
```

`uid` uses `Math.random`: fine for keys, not for secrets.

### Text

`scramble(element, options)` turns random symbols into a text, letter by letter. It returns a function
that stops the animation and shows the final text.

```js
const title = document.querySelector('h1');

const stop = Burlak.Text.scramble(title);

stop();
```

| Option | Default | Purpose |
| --- | --- | --- |
| `text` | the text of the element | final text |
| `glyphs` | capital Latin letters, digits and symbols | characters to pick from |
| `characterDelay` | `55` | milliseconds to reveal one character |
| `frameDelay` | `40` | milliseconds between changes of the symbols |

The content is replaced with plain text, so nested tags are lost. Before starting again on the same
element call the previous `stop`. With `prefers-reduced-motion` the final text appears at once.

### Map

`getDistance(first, second)` returns the great-circle distance in meters between two
`[latitude, longitude]` points.

```js
Burlak.Map.getDistance([55.7558, 37.6173], [52.52, 13.405]); // 1608831
```

### DOM

`create(tag, attributes, html, children)` returns an element, `children` is an element or an array of
them. `remove(element)` takes it out of its parent. `html` is written to `innerHTML`, so never pass
user input there.

```js
const title = Burlak.DOM.create('h2', { class: 'title' }, 'Hello');
const card = Burlak.DOM.create('div', { id: 'card' }, null, [title]);
```

### Cookie

```js
Burlak.Cookie.set('theme', 'dark', 365);
Burlak.Cookie.get('theme'); // 'dark', or null when there is no such cookie
Burlak.Cookie.set('theme', '', -1); // remove
```

Without days the cookie lives until the browser is closed. Values are written as is, encode special
characters yourself.

### Url

| Function | Result |
| --- | --- |
| `getAll(url?)` | all query parameters as an object |
| `get(key, url?)` | one parameter |
| `set({ params, url?, pushState? })` | the new address; an empty string removes a parameter, `pushState: true` also updates the address bar |
| `isValidURL(url)` | `true` for an absolute URL |

`url` is the current address by default. Values come back percent-encoded, use `decodeURIComponent`.

```js
Burlak.Url.getAll('https://example.com/?page=2'); // { page: '2' }
Burlak.Url.set({ url: 'https://example.com/?page=2', params: { page: 3 } }); // 'https://example.com/?page=3'
```

### Detection

`isMobile()` looks for iPhone, iPad, iPod or Android in the user agent.

```js
if (Burlak.Detection.isMobile()) {
  document.body.classList.add('is-mobile');
}
```

### Emitter

```js
const emitter = new Burlak.Emitter();
const listener = (data) => console.log(data);

emitter.on('message', listener);
emitter.publish('message', 'hello');
emitter.off('message', listener);
```

### Request

A promise around `fetch`. The body is JSON both ways, a status outside 2xx rejects with the parsed
response.

```js
const todos = await Burlak.Request({
  baseUrl: 'https://jsonplaceholder.typicode.com',
  url: '/todos',
  data: { id: 1 },
});
```

Sending data and handling an error:

```js
try {
  await Burlak.Request({
    url: '/api/orders',
    method: 'POST',
    data: { product: 7, count: 2 },
    additionalHeaders: { 'X-Source': 'landing' },
  });
} catch (error) {
  console.log(error);
}
```

Working before the API is ready:

```js
const user = await Burlak.Request({
  url: '/api/user',
  mock: { data: { name: 'Anna' }, delay: 300 },
});
```

| Option | Default | Purpose |
| --- | --- | --- |
| `url` | `''` | path, appended to `baseUrl` |
| `baseUrl` | `window.location.origin` | origin |
| `method` | `'GET'` | HTTP method |
| `data` | - | query parameters for `GET`, a JSON body otherwise |
| `dataToQuery` | `false` | send `data` in the query for any method |
| `responseParse` | `true` | parse JSON; `false` resolves with the raw `Response` |
| `additionalHeaders` | `{}` | extra headers |
| `additionalOptions` | `{}` | extra `fetch` options |
| `catcher` | - | called with the error before the promise rejects |
| `mock` | - | `{ data, delay = 1000 }`, answers without the network |

### InView

Tells when elements enter and leave the viewport. The target is a selector, an element or a `NodeList`.

```js
new Burlak.InView('.item', {
  offset: { top: -40, bottom: 0 },
  in: (element) => element.classList.add('is-visible'),
  out: (element, direction) => element.classList.remove('is-visible'),
});
```

| Option | Purpose |
| --- | --- |
| `in(element)` | called for each visible element on every check |
| `out(element, direction)` | called for each hidden element, `direction` is `'top'` or `'bottom'` |
| `activeList(elements)` | all visible elements |
| `offset` | a number or `{ top, bottom }`, positive values extend the viewport |
| `dynamicDom` | `true` to look the selector up again on every check |
| `intervalChecking` | also check every N milliseconds |

Checks run on creation, scroll and resize.

### AjaxNavigation

Turns ordinary links into partial page loads: requests the page, replaces the container, the title and
the body class, updates the history.

```js
const navigation = new Burlak.AjaxNavigation({
  container: '#app',
  navItems: 'a.ajax',
  preloader: true,
  afterRendered: (container) => console.log(container),
});

navigation.goTo('/about');
```

| Option | Default | Purpose |
| --- | --- | --- |
| `container` | `'#app'` | replaced element, must exist on every page |
| `navItems` | `'.ajax'` | links to intercept |
| `preloader` | `false` | add `.preloader > .preloader-spinner` while loading, with `.preloader__visible` when shown; styles are yours |
| `beforeInit`, `afterInit` | - | called once |
| `beforeRendered`, `afterRendered(container)` | - | called around each load |

Create it before the window `load` event, and answer `POST` requests with full HTML pages: that is the
method it uses, so static hosting will not work.

## Known limitations

- `InView` and `AjaxNavigation` have no `destroy`: their window listeners stay until the page is closed.
- A chart whose canvas is hidden or removed from the page skips drawing, call `destroy` when it is no longer needed.
- A Donut needs room for its ring: with the default settings a canvas lower than about 150px stays empty, reduce `data.styles.width`.
- Chart texts are always set in Arial, tooltip captions are in English.

## Development

```sh
npm install
npm run dev
```

| Script | Result |
| --- | --- |
| `npm run dev` | the demo on `localhost:8080` with hot reload |
| `npm run build_app` | the demo in `docs/`, served by GitHub Pages |
| `npm run build_package` | the package: `package/` for npm, `dist/` as UMD |
| `npm run build` | everything |

`npm run dev` does not touch `docs/`, so run `npm run build_app` before a commit to update the demo.

### Structure

```
src/package/            the package
  index.ts              public exports
  Chart/index.ts        exported charts
  Chart/modules/index.ts      base class: canvas, animation, hover, tooltip
  Chart/modules/settings.ts   shared defaults
  Chart/modules/<Name>/       a chart and its defaults
  Chart/common.ts       colors, geometry, deepMerge
  Chart/extensions.ts   extra methods of CanvasRenderingContext2D
  <Name>/index.ts       re-exports the helpers of the module
  <Name>/<helper>.ts    one helper per file, built as `burlak/<Name>/<helper>`
src/app/                the demo
  index.ts              page layout
  hero/                 live wall of charts on the first screen
  sections/             one file per section of the page
  components.ts         buttons, toggles, code blocks
  examples.ts           code examples shown in the demo
  theme.ts              light and dark themes, chart colors
docs/                   built demo, do not edit
package/                built package, not in git, do not edit
assets/preview.png      picture for this file and link previews
```

### Adding a chart

`src/package/Chart/modules/Boilerplate` is a small working chart to start from. It is not exported, so
it does not get into the bundle.

1. Copy the folder, rename the class and add the name to `EType` in `modules/types.ts`.
2. Describe the defaults in `settings.ts` and the input in `prepareData`.
3. Draw in `draw`: multiply sizes by `state.loading` for the entrance animation, set `hovered` of each
   item and use its `state` from 0 to 1 for the hover animation. Call `hover(items)` last: it moves the
   states, draws the tooltip from `getTooltip` and calls `onHover`.
4. Export the class from `src/package/Chart/index.ts` and add a demo to `src/app/sections/charts.ts`.

### Adding a utility

1. Create `src/package/<Name>/<helper>.ts` with a named export. The build picks the file up by itself.
2. Re-export it from `src/package/<Name>/index.ts`.
3. For a new module, export it from `src/package/index.ts`.
4. Describe it in this file.

### Release

1. `npm version <version> --no-git-tag-version`
2. `npm run build` - the demo shows the version, so build after changing it.
3. Commit and push: `docs/` is the live demo.
4. `npm publish` - rebuilds `package/` before publishing.

## License

MIT
