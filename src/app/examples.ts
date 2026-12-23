export type TExample = { label: string; code: string };

const chartImport = `import { Chart } from 'burlak';`;

export const getUpdateExample = (name: string, data: string): TExample => ({
  label: 'Update',
  code: `const chart = new Chart.${name}({ element, data });

chart.setData(${data});

chart.setSettings({
  view: { styles: { background: '#ffffff' } },
  tooltip: { enabled: false },
});`,
});

export const getReactExample = (name: string): TExample => ({
  label: 'React',
  code: `import React from 'react';
${chartImport}

const ${name} = ({ data }) => {
  const canvasRef = React.useRef(null);
  const chartRef = React.useRef(null);

  React.useEffect(() => {
    if (chartRef.current) {
      chartRef.current.setData(data);
    } else {
      chartRef.current = new Chart.${name}({
        element: canvasRef.current,
        data,
      });
    }
  }, [data]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: 320 }} />;
};

export default ${name};`,
});

export const recipes: Record<string, TExample[]> = {
  Combo: [
    {
      label: 'Live data',
      code: `${chartImport}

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
}, 1000);`,
    },
    {
      label: 'Sparkline',
      code: `${chartImport}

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
});`,
    },
  ],
  Donut: [
    {
      label: 'Total in the center',
      code: `${chartImport}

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
});`,
    },
  ],
  Pie: [
    {
      label: 'With percents',
      code: `${chartImport}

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
});`,
    },
  ],
  Radar: [
    {
      label: 'Result and target',
      code: `${chartImport}

new Chart.Radar({
  element: document.querySelector('canvas'),
  data: {
    labels: ['Speed', 'Reach', 'Quality', 'Loyalty', 'Price'],
    datasets: [
      { name: 'Target', color: '#64748b', values: [9, 9, 9, 9, 9] },
      { name: 'Result', color: '#8b5cf6', values: [8, 6, 9, 5, 7] },
    ],
  },
  settings: {
    scheme: { count: 3 },
    data: { dots: { enabled: false } },
  },
});`,
    },
  ],
  Funnel: [
    {
      label: 'Flat',
      code: `${chartImport}

new Chart.Funnel({
  element: document.querySelector('canvas'),
  data: [
    { label: 'Visits', value: 5200, color: '#3b82f6' },
    { label: 'Sign-ups', value: 3740, color: '#6366f1' },
    { label: 'Purchases', value: 1480, color: '#8b5cf6' },
  ],
  settings: {
    area: { gradient: false, smooth: false, shadow: { enabled: false } },
    divider: { enabled: false },
  },
});`,
    },
  ],
};

export const calendarExamples: TExample[] = [
  {
    label: 'Result',
    code: `import { Date as BurlakDate } from 'burlak';

// January 2026, months count from 0
const days = BurlakDate.getMonth({ year: 2026, month: 0 });

days.length; // 35, five full weeks from Monday to Sunday

// December 29, fills the start of the first week
days[0]; // { day: 29, month: 11, year: 2025, previous: true }

// January 1, the month itself
days[3]; // { day: 1, month: 0, year: 2026, current: true }

// February 1, fills the end of the last week
days[34]; // { day: 1, month: 1, year: 2026, next: true }

// today, or undefined when it is not in the list
days.find((day) => day.today);`,
  },
  {
    label: 'Markup',
    code: `import { Date as BurlakDate } from 'burlak';

const calendar = document.querySelector('.calendar');

calendar.style.display = 'grid';
calendar.style.gridTemplateColumns = 'repeat(7, 1fr)';

calendar.replaceChildren(
  ...BurlakDate.getMonth().map(({ day, current, today }) => {
    const cell = document.createElement('span');

    cell.textContent = day;
    cell.classList.toggle('is-outside', !current);
    cell.classList.toggle('is-today', Boolean(today));

    return cell;
  })
);`,
  },
  {
    label: 'React',
    code: `import React from 'react';
import { Date as BurlakDate } from 'burlak';

const Calendar = ({ year, month }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
    {BurlakDate.getMonth({ year, month }).map((day) => (
      <span
        key={[day.year, day.month, day.day].join('-')}
        aria-current={day.today ? 'date' : undefined}
        style={{ opacity: day.current ? 1 : 0.4 }}
      >
        {day.day}
      </span>
    ))}
  </div>
);

export default Calendar;`,
  },
];

export const helperExamples: TExample[] = [
  {
    label: 'Date',
    code: `import { Date as BurlakDate } from 'burlak';

BurlakDate.format(new Date(2026, 0, 5), '{{dd}}.{{mm}}.{{yyyy}}');
// '05.01.2026'

BurlakDate.getDifference(new Date(2026, 0, 1), new Date(2026, 0, 3)).days;
// 2`,
  },
  {
    label: 'Money',
    code: `import { Money } from 'burlak';

Money.format(1234567); // '1 234 567'
Money.format('1234567.89'); // '1 234 567.89'
Money.format(1234567, ','); // '1,234,567'`,
  },
  {
    label: 'Random',
    code: `import { Random } from 'burlak';

Random.range(1, 6); // an integer from 1 to 6
Random.uid(); // a key for a list item, not for secrets`,
  },
  {
    label: 'Text',
    code: `import { Text as BurlakText } from 'burlak';

const title = document.querySelector('h1');

// random symbols turn into the text of the element
const stop = BurlakText.scramble(title);

stop(); // shows the final text at once

// replaces the text, slower and with other symbols
BurlakText.scramble(title, {
  text: 'Welcome',
  glyphs: '01',
  characterDelay: 100,
});`,
  },
  {
    label: 'Map',
    code: `import { Map as BurlakMap } from 'burlak';

const moscow = [55.7558, 37.6173];
const berlin = [52.52, 13.405];

BurlakMap.getDistance(moscow, berlin); // 1608831, in meters`,
  },
  {
    label: 'DOM',
    code: `import { DOM } from 'burlak';

const title = DOM.create('h2', { class: 'title' }, 'Hello');
const card = DOM.create('div', { id: 'card' }, null, [title]);

document.body.append(card);

DOM.remove(card);`,
  },
  {
    label: 'Cookie',
    code: `import { Cookie } from 'burlak';

Cookie.set('language', 'en', 365); // for 365 days
Cookie.get('language'); // 'en', or null when it is not set
Cookie.set('language', '', -1); // remove`,
  },
  {
    label: 'Url',
    code: `import { Url } from 'burlak';

Url.getAll('https://example.com/?page=2&sort=name');
// { page: '2', sort: 'name' }

Url.set({ url: 'https://example.com/?page=2', params: { page: 3 } });
// 'https://example.com/?page=3'

Url.isValidURL('example'); // false`,
  },
  {
    label: 'Detection',
    code: `import { Detection } from 'burlak';

if (Detection.isMobile()) {
  document.body.classList.add('is-mobile');
}`,
  },
  {
    label: 'Emitter',
    code: `import { Emitter } from 'burlak';

const emitter = new Emitter();
const listener = (text) => console.log(text);

emitter.on('message', listener);
emitter.publish('message', 'hello'); // logs 'hello'
emitter.off('message', listener);`,
  },
  {
    label: 'Request',
    code: `import { Request } from 'burlak';

const todos = await Request({
  baseUrl: 'https://jsonplaceholder.typicode.com',
  url: '/todos',
  data: { id: 1 }, // the query for GET, a JSON body otherwise
});

// answers without the network until the API is ready
const user = await Request({
  url: '/api/user',
  mock: { data: { name: 'Anna' }, delay: 300 },
});`,
  },
  {
    label: 'InView',
    code: `import { InView } from 'burlak';

new InView('.card', {
  in: (element) => element.classList.add('is-visible'),
  out: (element) => element.classList.remove('is-visible'),
});`,
  },
  {
    label: 'AjaxNavigation',
    code: `import { AjaxNavigation } from 'burlak';

// links with the class open without a full reload,
// the server has to answer POST requests with HTML pages
const navigation = new AjaxNavigation({
  container: '#app',
  navItems: 'a.ajax',
});

navigation.goTo('/about');`,
  },
];
