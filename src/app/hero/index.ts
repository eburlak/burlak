import * as Burlak from '../../package';
import { deepMerge } from '../../package/Chart/common';

import { createElement } from '../components';
import { getReducedMotion } from '../helpers';
import { getChartTheme, onThemeChange } from '../theme';

import {
  getLineProgressAt,
  getMonthAt,
  getRevenueAt,
  getYearAt,
  monthCount,
} from './year';

type TYear = ReturnType<typeof getYearAt>;
type TName = keyof TYear;
type TChart = InstanceType<(typeof Burlak.Chart)[TName]>;

const followRates = { scrub: 16, back: 4 };
const renderPrecision = 0.002;
const year = new Date().getFullYear();

const settings: Record<TName, Record<string, unknown>> = {
  Combo: {
    offset: { top: 12, right: 16, bottom: 28, left: 16 },
    grid: {
      offset: { top: 4, right: 0, bottom: 0, left: 0 },
      styles: { borderColor: 'transparent' },
      horizontal: { enabled: false },
      vertical: { enabled: false },
    },
    values: { enabled: false },
    labels: { styles: { fontSize: 10 } },
    data: { bar: { offset: 8 }, line: { dots: { width: 3 } } },
  },
  Donut: {
    offset: { top: 10, right: 10, bottom: 14, left: 10 },
    data: { styles: { width: 26 }, volumed: false },
    texts: { center: { enabled: true, styles: { fontSize: 18 } } },
  },
  Radar: {
    offset: { top: 24, right: 46, bottom: 24, left: 46 },
    labels: { styles: { fontSize: 10 }, offset: 12 },
    data: { dots: { styles: { width: 2 } } },
  },
  Funnel: {
    offset: { top: 8, right: 0, bottom: 0, left: 0 },
    padding: { top: 4, bottom: 8, left: 16 },
    label: { styles: { fontSize: 11 } },
    value: { styles: { fontSize: 17 } },
    percent: { styles: { fontSize: 11 } },
  },
  Pie: {
    offset: { top: 10, right: 10, bottom: 14, left: 10 },
    data: { volumed: false },
  },
};

const getMonthName = (month: number) =>
  new Date(year, month).toLocaleDateString('en', { month: 'short' });

const getDayAt = (time: number) => {
  const month = getMonthAt(time);
  const dayCount = new Date(year, month + 1, 0).getDate();

  return Math.min(Math.floor((time - month) * dayCount) + 1, dayCount);
};

const getDateLabel = (time: number) =>
  `${getDayAt(time)} ${getMonthName(getMonthAt(time))}`;

const getLeader = (items: TYear['Donut']) => {
  const total = items.reduce((sum, { value }) => sum + value, 0);
  const leader = items.reduce((best, item) =>
    item.value > best.value ? item : best
  );

  return `${leader.label} ${Math.round((leader.value / total) * 100)}%`;
};

const createTile = (name: string, target: string, content: HTMLElement) => {
  const reading = createElement('span', 'tile-reading');
  const element = createElement(
    'a',
    `tile tile-${name.toLowerCase()}`,
    [
      createElement('span', 'tile-caption', [
        createElement('span', '', [name]),
        reading,
      ]),
      content,
    ],
    { href: `#${target}`, 'aria-label': `Go to ${name}` }
  );

  return { element, reading };
};

const createCalendarTile = () => {
  const days = createElement('span', 'tile-days');
  const { element, reading } = createTile('Calendar', 'calendar', days);
  const rendered = { month: -1 };

  const renderMonth = (month: number) => {
    const isPastYearPart = month < new Date().getMonth();
    const items = Burlak.Date.getMonth({ year, month });
    const today = items.findIndex((day) => day.today);

    rendered.month = month;
    days.replaceChildren(
      ...items.map(({ day, current }, index) =>
        createElement(
          'span',
          [
            current && 'is-current',
            current && (isPastYearPart || index < today) && 'is-passed',
            current && index === today && 'is-today',
          ]
            .filter(Boolean)
            .join(' '),
          [String(day)]
        )
      )
    );
  };

  const render = (time: number) => {
    const month = getMonthAt(time);
    const selected = getDayAt(time);

    if (month !== rendered.month) {
      renderMonth(month);
    }

    days
      .querySelectorAll('.is-current')
      .forEach((day, index) =>
        day.classList.toggle('is-selected', index + 1 === selected)
      );
    reading.textContent = getDateLabel(time);
  };

  return { element, render };
};

const createWall = () => {
  const names = Object.keys(settings) as TName[];
  const calendar = createCalendarTile();
  const charts = names.map((name) => {
    const canvas = createElement<HTMLCanvasElement>('canvas');

    return {
      name,
      canvas,
      chart: null as TChart | null,
      ...createTile(name, `chart-${name.toLowerCase()}`, canvas),
    };
  });

  const getReadings = (data: TYear, time: number): Record<TName, string> => ({
    Combo: `${getMonthName(getMonthAt(time))} ${year}`,
    Donut: getLeader(data.Donut),
    Radar: `Reach ${data.Radar.datasets[1].values[1].toFixed(1)}`,
    Funnel: `${data.Funnel[data.Funnel.length - 1].value} paid`,
    Pie: getLeader(data.Pie),
  });

  const getThemed = (name: TName) =>
    deepMerge(getChartTheme(), structuredClone(settings[name]));

  const render = (time: number) => {
    const data = getYearAt(time);
    const readings = getReadings(data, time);

    charts.forEach((tile) => {
      tile.reading.textContent = readings[tile.name];

      if (tile.name === 'Combo' && tile.chart) {
        tile.chart.settings.data.line.progress = getLineProgressAt(time);
      }

      if (tile.name === 'Donut' && tile.chart) {
        tile.chart.settings.texts.center.value = `${Math.round(getRevenueAt(time))}k`;
      }

      tile.chart?.setData(data[tile.name]);
    });
  };

  const mount = (time: number) => {
    const data = getYearAt(time);

    charts.forEach((tile) => {
      tile.chart = new Burlak.Chart[tile.name]({
        element: tile.canvas,
        data: data[tile.name],
        settings: {
          animated: !getReducedMotion(),
          replay: { enabled: true },
          ...getThemed(tile.name),
        },
      });
    });
    onThemeChange(() =>
      charts.forEach(({ chart, name }) => chart?.setSettings(getThemed(name)))
    );
  };

  const tiles = [...charts.map(({ element }) => element), calendar.element];

  tiles.forEach((tile, index) =>
    tile.style.setProperty('--index', String(index))
  );

  return {
    element: createElement('div', 'wall', tiles),
    mount,
    render,
    renderCalendar: calendar.render,
  };
};

const getToday = () => {
  const now = new Date();
  const dayCount = new Date(year, now.getMonth() + 1, 0).getDate();

  return now.getMonth() + (now.getDate() - 0.5) / dayCount;
};

export const createYear = () => {
  const today = getToday();
  const reducedMotion = getReducedMotion();
  const wall = createWall();
  const time = {
    current: today,
    target: today,
    rendered: -1,
    followRate: followRates.back,
    selected: false,
  };
  const frame = { id: 0, renderedAt: 0, mounted: false };

  const date = createElement('span', 'playhead-date');
  const playhead = createElement('div', 'playhead', [date], {
    'aria-hidden': 'true',
  });
  const range = createElement<HTMLInputElement>('input', 'ruler-range', [], {
    type: 'range',
    min: '0',
    max: String(monthCount),
    step: '0.01',
    'aria-label': 'Day of the year',
  });
  const ruler = createElement('div', 'ruler', [
    ...new Array(monthCount)
      .fill(null)
      .map((_, month) =>
        createElement('span', 'ruler-month', [getMonthName(month)], {
          'aria-hidden': 'true',
        })
      ),
    range,
  ]);
  const element = createElement('div', 'year', [wall.element, ruler, playhead]);

  const moveTo = (target: number, followRate: number) => {
    time.selected = followRate === followRates.scrub;
    time.target = Math.min(Math.max(target, 0), monthCount);
    time.followRate = followRate;
  };

  const render = () => {
    if (Math.abs(time.current - time.rendered) < renderPrecision) {
      return;
    }

    const label = getDateLabel(time.current);

    time.rendered = time.current;
    wall.render(time.current);
    wall.renderCalendar(time.selected ? time.current : today);
    element.style.setProperty('--passed', String(time.current / monthCount));
    range.value = String(time.current);
    range.setAttribute('aria-valuetext', label);
    date.textContent = label;
    ruler.querySelectorAll('.ruler-month').forEach((name, month) =>
      name.classList.toggle('is-active', month === getMonthAt(time.current))
    );
  };

  const loop = (now: number) => {
    const elapsed = Math.min((now - frame.renderedAt) / 1000, 0.05);

    frame.renderedAt = now;
    time.current = reducedMotion
      ? time.target
      : time.current +
        (time.target - time.current) *
          (1 - Math.exp(-elapsed * time.followRate));
    render();
    frame.id = requestAnimationFrame(loop);
  };

  range.addEventListener('input', () =>
    moveTo(Number(range.value), followRates.scrub)
  );
  element.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') {
      const bounds = element.getBoundingClientRect();

      moveTo(
        ((event.clientX - bounds.left) / bounds.width) * monthCount,
        followRates.scrub
      );
      element.classList.add('is-scrubbed');
    }
  });
  element.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') {
      moveTo(today, followRates.back);
      element.classList.remove('is-scrubbed');
    }
  });

  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame.id);

    if (entry.isIntersecting) {
      if (!frame.mounted) {
        frame.mounted = true;
        wall.mount(time.current);
      }

      frame.renderedAt = performance.now();
      frame.id = requestAnimationFrame(loop);
    }
  }).observe(element);

  return element;
};
