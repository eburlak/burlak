import * as Burlak from '../../package';
import { deepMerge } from '../../package/Chart/common';

import {
  createButton,
  createDemo,
  createElement,
  createExamples,
  createRange,
  createRow,
  createSection,
  createToggle,
} from '../components';
import { getReactExample, getUpdateExample, recipes } from '../examples';
import { getLiteral, getReducedMotion, whenVisible } from '../helpers';
import { getChartTheme, onThemeChange } from '../theme';

const palette = [
  '#3b82f6',
  '#0ea371',
  '#d97706',
  '#e11d48',
  '#8b5cf6',
  '#0891b2',
  '#db2777',
  '#65a30d',
];

type TSettings = Record<string, unknown>;

type TChartName = keyof typeof Burlak.Chart;

type TApi = {
  setSettings: (settings: TSettings) => void;
  refreshData: () => void;
};

type TChartDemo = {
  name: TChartName;
  description: string;
  height: number;
  settings: TSettings;
  dataExample: string;
  getData: () => unknown;
  randomize: () => void;
  getControls: (api: TApi) => HTMLElement[];
};

const mountChart = (
  name: TChartName,
  canvas: HTMLCanvasElement,
  data: unknown,
  settings: TSettings
) => {
  const chart = new Burlak.Chart[name]({
    element: canvas,
    data,
    settings: deepMerge(
      {
        animated: !getReducedMotion(),
        replay: { enabled: true },
        ...getChartTheme(),
      },
      structuredClone(settings)
    ),
  });

  onThemeChange(() => chart.setSettings(getChartTheme()));

  return chart;
};

const createChartDemo = ({
  name,
  description,
  height,
  settings,
  dataExample,
  getData,
  randomize,
  getControls,
}: TChartDemo) => {
  let chart: ReturnType<typeof mountChart> | null = null;

  const canvas = createElement<HTMLCanvasElement>('canvas', 'chart', [], {
    style: `--chart-height: ${height}px`,
    role: 'img',
    'aria-label': `${name} chart example`,
  });

  const getCode = () => `import { Chart } from 'burlak';

const chart = new Chart.${name}({
  element: document.querySelector('canvas'),
  data: ${dataExample.replace(/\n/g, '\n  ')},
  settings: ${getLiteral(settings).replace(/\n/g, '\n  ')},
});`;

  const examples = createExamples([
    { label: 'Create', code: getCode() },
    getUpdateExample(name, dataExample),
    ...recipes[name],
    getReactExample(name),
  ]);

  const api: TApi = {
    setSettings: (nextSettings) => {
      deepMerge(settings, structuredClone(nextSettings));
      chart?.setSettings(nextSettings);
      examples.setCode(0, getCode());
    },
    refreshData: () => chart?.setData(getData()),
  };

  whenVisible(canvas, () => {
    chart = mountChart(name, canvas, getData(), settings);
  });

  return createDemo({
    id: `chart-${name.toLowerCase()}`,
    title: `Chart.${name}`,
    description,
    children: [
      canvas,
      createRow(
        createButton('Randomize', () => {
          randomize();
          api.refreshData();
        }),
        createButton('Replay', () => {
          if (chart && chart.state.loading >= 1) {
            chart.state.loading = 0;
            chart.loading();
          }
        }),
        createToggle('Tooltip', true, (enabled) =>
          api.setSettings({ tooltip: { enabled } })
        ),
        createToggle('Hover', true, (enabled) =>
          api.setSettings({ data: { hover: { enabled } } })
        ),
        ...getControls(api)
      ),
      examples.element,
    ],
  });
};

const getRandomValues = (count: number, min: number, max: number) =>
  new Array(count).fill(null).map(() => Burlak.Random.range(min, max));

type TComboType = 'bar' | 'line' | 'dot';

type TComboDataset = { name: string; type: TComboType; values: number[] };

const createCombo = () => {
  const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
  const colors = ['#3b82f6', '#ec4899', '#22d3ee', '#a78bfa'];
  const state = {
    visible: { bar: true, line: true, dot: true },
    smooth: true,
    datasets: [
      { name: 'Income', type: 'bar', values: [42, 48, 39, 56, 61, 58, 70, 76] },
      {
        name: 'Refunds',
        type: 'bar',
        values: [-8, -12, -6, -15, -9, -11, -18, -10],
      },
      { name: 'Profit', type: 'line', values: [24, 27, 22, 30, 38, 34, 41, 52] },
      { name: 'Forecast', type: 'dot', values: [30, 34, 36, 40, 44, 48, 53, 58] },
    ] as TComboDataset[],
  };

  const createTypeToggle = (
    api: TApi,
    label: string,
    type: keyof typeof state.visible
  ) =>
    createToggle(label, true, (visible) => {
      state.visible[type] = visible;
      api.refreshData();
    });

  return createChartDemo({
    name: 'Combo',
    description:
      'Bars, lines and dots on one pair of axes, negative values included. The tooltip collects every dataset under the cursor.',
    height: 380,
    settings: {
      grid: { horizontal: { step: 4 }, vertical: { step: 7 } },
      values: { count: 6, digits: 0 },
    },
    dataExample: `{
  labels: ['Jan', 'Feb', 'Mar'],
  datasets: [
    { name: 'Income', type: 'bar', values: [42, 48, 39], color: '#3b82f6' },
    { name: 'Profit', type: 'line', smooth: true, values: [24, 27, 22] },
    { name: 'Forecast', type: 'dot', values: [30, 34, 36] },
  ],
}`,
    getData: () => {
      const datasets = state.datasets
        .map((dataset, index) => ({
          ...dataset,
          color: colors[index],
          smooth: state.smooth,
        }))
        .filter((dataset) => state.visible[dataset.type]);

      return { labels, datasets };
    },
    randomize: () => {
      state.datasets.forEach((dataset) => {
        dataset.values = getRandomValues(labels.length, -30, 90);
      });
    },
    getControls: (api) => [
      createTypeToggle(api, 'Bars', 'bar'),
      createTypeToggle(api, 'Line', 'line'),
      createTypeToggle(api, 'Dots', 'dot'),
      createToggle('Smooth line', true, (smooth) => {
        state.smooth = smooth;
        api.refreshData();
      }),
      createToggle('Area', true, (enabled) =>
        api.setSettings({ data: { line: { area: { enabled } } } })
      ),
      createToggle('Glow', true, (enabled) =>
        api.setSettings({ data: { line: { glow: { enabled } } } })
      ),
      createToggle('Bar gradient', true, (enabled) =>
        api.setSettings({ data: { bar: { gradient: { enabled } } } })
      ),
      createToggle('Points on line', true, (enabled) =>
        api.setSettings({ data: { line: { dots: { enabled } } } })
      ),
      createToggle('Horizontal grid', true, (enabled) =>
        api.setSettings({ grid: { horizontal: { enabled } } })
      ),
      createToggle('Vertical grid', true, (enabled) =>
        api.setSettings({ grid: { vertical: { enabled } } })
      ),
      createToggle('Dashed grid', false, (dashed) =>
        api.setSettings({ grid: { styles: { dash: dashed ? [4, 4] : [] } } })
      ),
      createToggle('Labels', true, (enabled) =>
        api.setSettings({ labels: { enabled } })
      ),
      createToggle('Values', true, (enabled) =>
        api.setSettings({ values: { enabled } })
      ),
      createRange({
        label: 'Bar gap',
        min: 0,
        max: 40,
        value: 10,
        onInput: (offset) => api.setSettings({ data: { bar: { offset } } }),
      }),
      createRange({
        label: 'Bar radius',
        min: 0,
        max: 20,
        value: 0,
        onInput: (radius) => api.setSettings({ data: { bar: { radius } } }),
      }),
    ],
  });
};

const sliceNames = [
  'Search',
  'Direct',
  'Social',
  'Referral',
  'Email',
  'Ads',
  'Affiliate',
  'Other',
];

const createSliceState = (count: number) => ({
  count,
  values: [38, 24, 16, 12, 10, 8, 6, 4],
});

const getSliceData = ({ count, values }: ReturnType<typeof createSliceState>) =>
  values.slice(0, count).map((value, index) => ({
    label: sliceNames[index],
    value,
    color: palette[index],
  }));

const sliceDataExample = `[
  { label: 'Search', value: 38, color: '#3b82f6' },
  { label: 'Direct', value: 24, color: '#0ea371' },
  { label: 'Social', value: 16 },
]`;

const getSliceControls = (
  api: TApi,
  state: ReturnType<typeof createSliceState>
) => [
  createToggle('Volume', true, (volumed) =>
    api.setSettings({ data: { volumed } })
  ),
  createToggle('Percents', true, (enabled) =>
    api.setSettings({ texts: { slicePercent: { enabled } } })
  ),
  createRange({
    label: 'Slices',
    min: 1,
    max: sliceNames.length,
    value: state.count,
    onInput: (count) => {
      state.count = count;
      api.refreshData();
    },
  }),
  createRange({
    label: 'Hover growth',
    min: 0,
    max: 30,
    value: 20,
    onInput: (value) => api.setSettings({ data: { hover: { value } } }),
  }),
];

const createDonut = () => {
  const state = createSliceState(5);

  return createChartDemo({
    name: 'Donut',
    description:
      'Shares of a whole with an optional caption in the middle. A slice grows and brightens under the cursor.',
    height: 340,
    settings: {
      data: { styles: { width: 70 } },
      texts: {
        center: { enabled: true, value: '100%' },
        slicePercent: { enabled: true, styles: { fontSize: 12 } },
      },
    },
    dataExample: sliceDataExample,
    getData: () => getSliceData(state),
    randomize: () => {
      state.values = getRandomValues(sliceNames.length, 5, 40);
    },
    getControls: (api) => [
      ...getSliceControls(api, state),
      createToggle('Center text', true, (enabled) =>
        api.setSettings({ texts: { center: { enabled } } })
      ),
      createRange({
        label: 'Width',
        min: 10,
        max: 110,
        value: 70,
        onInput: (width) =>
          api.setSettings({ data: { styles: { width } } }),
      }),
    ],
  });
};

const createPie = () => {
  const state = createSliceState(4);

  return createChartDemo({
    name: 'Pie',
    description:
      'The same data and settings as Donut, drawn as full sectors.',
    height: 340,
    settings: {
      texts: { slicePercent: { enabled: true, styles: { fontSize: 12 } } },
    },
    dataExample: sliceDataExample,
    getData: () => getSliceData(state),
    randomize: () => {
      state.values = getRandomValues(sliceNames.length, 5, 40);
    },
    getControls: (api) => getSliceControls(api, state),
  });
};

const createRadar = () => {
  const labels = ['Speed', 'Range', 'Comfort', 'Safety', 'Price', 'Design'];
  const state = {
    count: 2,
    values: [
      [8, 6, 7, 9, 5, 8],
      [5, 9, 6, 7, 8, 4],
      [7, 4, 9, 5, 6, 9],
    ],
  };

  return createChartDemo({
    name: 'Radar',
    description:
      'Several datasets compared over the same set of axes, scaled to the largest value.',
    height: 380,
    settings: { scheme: { count: 4 } },
    dataExample: `{
  labels: ['Speed', 'Range', 'Comfort'],
  datasets: [
    { name: 'Model A', values: [8, 6, 7], color: '#3b82f6' },
    { name: 'Model B', values: [5, 9, 6], color: '#0ea371' },
  ],
}`,
    getData: () => ({
      labels,
      datasets: state.values.slice(0, state.count).map((values, index) => ({
        name: `Model ${'ABC'[index]}`,
        values,
        color: palette[index],
      })),
    }),
    randomize: () => {
      state.values = state.values.map(() =>
        getRandomValues(labels.length, 2, 10)
      );
    },
    getControls: (api) => [
      createToggle('Labels', true, (enabled) =>
        api.setSettings({ labels: { enabled } })
      ),
      createToggle('Dots', true, (enabled) =>
        api.setSettings({ data: { dots: { enabled } } })
      ),
      createRange({
        label: 'Datasets',
        min: 1,
        max: 3,
        value: state.count,
        onInput: (count) => {
          state.count = count;
          api.refreshData();
        },
      }),
      createRange({
        label: 'Rings',
        min: 1,
        max: 10,
        value: 4,
        onInput: (count) => api.setSettings({ scheme: { count } }),
      }),
    ],
  });
};

const createFunnel = () => {
  const labels = [
    'Visits',
    'Sign-ups',
    'Trials',
    'Purchases',
    'Renewals',
    'Referrals',
  ];
  const colors = [
    '#3b82f6',
    '#6366f1',
    '#8b5cf6',
    '#a855f7',
    '#d946ef',
    '#ec4899',
  ];
  const state = { count: 5, values: [5200, 3740, 2310, 1480, 920, 310] };

  return createChartDemo({
    name: 'Funnel',
    description:
      'Steps of a process from left to right. Each one shows its value and the share of the first step that got there.',
    height: 380,
    settings: {
      offset: { top: 10, right: 0, bottom: 10, left: 0 },
      padding: { top: 16, left: 12 },
      area: {
        gradient: true,
        smooth: true,
        shadow: { enabled: true, count: 2, size: 16, opacity: 0.28 },
      },
    },
    dataExample: `[
  { label: 'Visits', value: 5200, color: '#3b82f6' },
  { label: 'Sign-ups', value: 3740, color: '#6366f1' },
  { label: 'Trials', value: 2310 },
]`,
    getData: () =>
      labels.slice(0, state.count).map((label, index) => ({
        label,
        value: state.values[index],
        color: colors[index],
      })),
    randomize: () => {
      state.values = getRandomValues(labels.length, 100, 6000).sort(
        (first, second) => second - first
      );
    },
    getControls: (api) => [
      createToggle('Gradient', true, (gradient) =>
        api.setSettings({ area: { gradient } })
      ),
      createToggle('Smooth', true, (smooth) =>
        api.setSettings({ area: { smooth } })
      ),
      createToggle('Labels', true, (enabled) =>
        api.setSettings({ label: { enabled } })
      ),
      createToggle('Values', true, (enabled) =>
        api.setSettings({ value: { enabled } })
      ),
      createToggle('Percents', true, (enabled) =>
        api.setSettings({ percent: { enabled } })
      ),
      createToggle('Dividers', true, (enabled) =>
        api.setSettings({ divider: { enabled } })
      ),
      createRange({
        label: 'Steps',
        min: 1,
        max: labels.length,
        value: state.count,
        onInput: (count) => {
          state.count = count;
          api.refreshData();
        },
      }),
      createToggle('Shadow', true, (enabled) =>
        api.setSettings({ area: { shadow: { enabled } } })
      ),
      createRange({
        label: 'Shadow count',
        min: 1,
        max: 5,
        value: 2,
        onInput: (count) => api.setSettings({ area: { shadow: { count } } }),
      }),
      createRange({
        label: 'Shadow size',
        min: 2,
        max: 40,
        value: 16,
        onInput: (size) => api.setSettings({ area: { shadow: { size } } }),
      }),
      createRange({
        label: 'Shadow opacity',
        min: 5,
        max: 100,
        value: 28,
        onInput: (percent) =>
          api.setSettings({ area: { shadow: { opacity: percent / 100 } } }),
      }),
      createRange({
        label: 'Top padding',
        min: 0,
        max: 40,
        value: 16,
        onInput: (top) => api.setSettings({ padding: { top } }),
      }),
    ],
  });
};

export const createCharts = () =>
  createSection({
    id: 'charts',
    title: 'Charts',
    lead: 'Five charts on a plain canvas. Everything below reacts to the cursor, and every control changes a real setting.',
    demos: [
      createCombo(),
      createDonut(),
      createPie(),
      createRadar(),
      createFunnel(),
    ],
  });
