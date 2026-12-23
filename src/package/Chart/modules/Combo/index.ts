import Chart from '../';
import {
  generateRandomColor,
  colorChangeTone,
  getHex,
  getTransparent,
  deepMerge,
} from '../../common';
import settings from './settings';
import { ERenderBy, EType, TProps } from '../types';

type TData = {
  labels: string[];
  datasets: Array<{
    name: string;
    type: 'line' | 'dot' | 'bar';
    values: number[];
    color?: string;
    smooth?: boolean;
  }>;
};

type TValue = {
  name: string;
  value: number;
  index: number;
  state: number;
  color: string;
  x: number;
  y: number;
  area: {
    xStart: number;
    yStart: number;
    xEnd: number;
    yEnd: number;
  };
  first?: boolean;
  last?: boolean;
  hovered?: boolean;
};

type TDataset = {
  index: number;
  name: string;
  sameCount: number;
  sameIndex: number;
  smooth?: boolean;
  type: 'line' | 'dot' | 'bar';
  values: TValue[];
  color: string;
};

type TPreparedData = {
  labels: Array<{
    value: string;
    xStart?: number;
    xEnd?: number;
  }>;
  datasets: TDataset[];
};

const entranceStagger = 0.6;
const dotAppearanceDistance = 8;

export default class Combo extends Chart {
  constructor(props: TProps) {
    super({
      ...props,
      type: EType.COMBO,
      settings: deepMerge(structuredClone(settings), props.settings || {}),
    });
  }

  prepareData(data: TData): TPreparedData {
    const maxCount = Math.max(
      ...data.datasets.map((datasets) => (datasets.values || []).length)
    );

    if (data.datasets.some((dataset) => dataset.type === 'bar')) {
      this.settings.data.initialValue = 0;
    }

    return {
      labels: data.labels.map((label) => ({
        value: label,
      })),
      datasets: data.datasets.map((dataset, index) => {
        const color = getHex(dataset.color) || generateRandomColor();

        const sameDatasets = data.datasets.filter(
          (datasetInner) => datasetInner.type === dataset.type
        );

        return {
          ...dataset,
          color,
          sameCount: sameDatasets.length,
          sameIndex: sameDatasets.indexOf(dataset),
          index,
          values: [
            ...dataset.values,
            ...new Array(
              maxCount > dataset.values.length
                ? maxCount - dataset.values.length
                : 0
            ).fill(0),
          ].map((value, index) => ({
            name: dataset.name,
            index,
            color,
            value,
            state: 0,
            x: 0,
            y: 0,
            area: { xStart: 0, yStart: 0, xEnd: 0, yEnd: 0 },
          })),
        };
      }),
    };
  }

  getData = () => this.data as TPreparedData;

  alignLineToBars() {
    const bars = this.getData().datasets.find(({ type }) => type === 'bar');

    if (!bars) {
      return;
    }

    const { offset } = this.getSettings().data.line;
    const halfPartWidth =
      this.getRect('bar').width / (bars.values.length || 1) / 2;

    offset.left = halfPartWidth;
    offset.right = halfPartWidth;
  }

  grid() {
    const canvas = this.canvas;
    const settings = this.getSettings();

    if (!settings.grid.enabled) {
      return;
    }

    canvas.context.save();
    const left = 0 + settings.offset.left;
    const right =
      canvas.element.clientWidth - settings.offset.right - settings.offset.left;
    const top = 0 + settings.offset.top;
    const bottom =
      canvas.element.clientHeight -
      settings.offset.bottom -
      settings.offset.top;

    canvas.context.lineWidth = settings.grid.styles.borderWidth;
    canvas.context.strokeStyle = settings.grid.styles.borderColor;
    canvas.context.fillStyle = settings.grid.styles.background;

    if (settings.grid.styles.dash) {
      canvas.context.setLineDash(settings.grid.styles.dash);
    }

    canvas.context.beginPath();
    canvas.context.roundRect(
      left,
      top,
      right,
      bottom,
      settings.grid.styles.borderRadius
    );
    canvas.context.fill();
    canvas.context.closePath();
    canvas.context.stroke();
    canvas.context.restore();

    if (settings.grid.horizontal?.enabled) {
      canvas.context.save();
      const array = [];
      const step =
        (canvas.element.clientHeight -
          settings.offset.top -
          settings.offset.bottom) /
        (settings.grid.horizontal.step + 1);
      const stepPx =
        (canvas.element.clientHeight -
          settings.offset.top -
          settings.offset.bottom) /
        settings.grid.horizontal.step;
      const yStart = settings.offset.top;

      const styles = {
        ...settings.grid.styles,
        ...(settings.grid.horizontal.styles || {}),
      };

      const type = settings.grid.horizontal.type || settings.grid.type;

      if (type === 'px') {
        for (let i = 1; i < stepPx; i++) {
          let y = yStart + i * settings.grid.horizontal.step;
          array.push(y);
        }
      } else {
        for (let i = 1; i < settings.grid.horizontal.step + 1; i++) {
          let y = yStart + i * step;
          array.push(y);
        }
      }

      canvas.context.lineWidth = styles.borderWidth;
      canvas.context.strokeStyle = styles.borderColor;

      if (styles.dash) {
        canvas.context.setLineDash(styles.dash);
      }

      for (let i = 0; i <= array.length - 1; i++) {
        canvas.context.beginPath();
        canvas.context.lineTo(0 + settings.offset.left, array[i]);
        canvas.context.lineTo(
          canvas.element.clientWidth - settings.offset.right,
          array[i]
        );
        canvas.context.stroke();
      }
      canvas.context.restore();
    }

    if (settings.grid.vertical?.enabled) {
      canvas.context.save();
      const array = [];
      const step =
        (canvas.element.clientWidth -
          settings.offset.right -
          settings.offset.left) /
        (settings.grid.vertical.step + 1);
      const stepPx =
        (canvas.element.clientWidth -
          settings.offset.right -
          settings.offset.left) /
        settings.grid.vertical.step;
      const xStart = settings.offset.left;
      const styles = {
        ...settings.grid.styles,
        ...(settings.grid.vertical.styles || {}),
      };
      const type = settings.grid.vertical.type || settings.grid.type;

      if (type === 'px') {
        for (let i = 1; i < stepPx; i++) {
          let x = xStart + i * settings.grid.vertical.step;
          array.push(x);
        }
      } else {
        for (let i = 1; i < settings.grid.vertical.step + 1; i++) {
          let x = xStart + i * step;
          array.push(x);
        }
      }

      canvas.context.lineWidth = styles.borderWidth;
      canvas.context.strokeStyle = styles.borderColor;
      if (styles.dash) {
        canvas.context.setLineDash(styles.dash);
      }
      for (let i = 0; i <= array.length - 1; i++) {
        canvas.context.beginPath();
        canvas.context.lineTo(array[i], 0 + settings.offset.top);
        canvas.context.lineTo(
          array[i],
          canvas.element.clientHeight - settings.offset.bottom
        );
        canvas.context.stroke();
      }
      canvas.context.restore();
    }
    canvas.context.restore();
  }

  labels() {
    const canvas = this.canvas;
    const data = this.getData();
    const settings = this.getSettings();
    const count = data.labels.length;

    if (!settings.labels?.enabled || !count) {
      return;
    }

    const lineRect = this.getRect('line');
    const viewRect = this.getRect('view');
    const width = lineRect.width / (count - 1);
    const start = lineRect.left;
    const y = canvas.element.clientHeight - settings.offset.bottom / 2;

    data.labels.forEach((label, index) => {
      const x = start + width * index;
      canvas.context.font =
        '100 ' + settings.labels.styles.fontSize + 'px arial';
      canvas.context.fillStyle = settings.labels.styles.color;
      canvas.context.textAlign = 'center';
      canvas.context.textBaseline = 'middle';

      if (!index) {
        label.xStart = viewRect.left;
        label.xEnd = x + width / 2;
      } else if (index === count - 1) {
        label.xStart = x - width / 2;
        label.xEnd = viewRect.width + viewRect.left;
      } else {
        label.xStart = x - width / 2;
        label.xEnd = x + width / 2;
      }
      canvas.context.fillText(label.value, x, y);
    });
  }

  values() {
    const canvas = this.canvas;
    const settings = this.getSettings();

    if (!settings.values?.enabled) {
      return;
    }

    const x = settings.offset.left / 2;
    const values = this.getValues();
    const max = Math.max(...values);
    const min = Math.min(...values);

    canvas.context.font = '100 ' + settings.values.styles.fontSize + 'px arial';
    canvas.context.fillStyle = settings.values.styles.color;
    canvas.context.textAlign = 'center';
    canvas.context.textBaseline = 'middle';

    const texts = [];
    const step = (max - min) / (settings.values.count - 1);

    for (let i = 0; i <= settings.values.count - 1; i++) {
      const value = max - step * i;

      texts.push({
        value: i === 0 ? max : i === settings.values.count - 1 ? min : value,
        x,
        y: this.getInterpolation(value, values),
      });
    }

    texts.forEach((text) => {
      canvas.context.fillText(
        text.value.toFixed(settings.values.digits),
        text.x,
        text.y
      );
    });
  }

  getEntrance(index: number, count: number) {
    const delay = (index / count) * entranceStagger;
    const progress = this.state.loading * (1 + entranceStagger) - delay;

    return 1 - (1 - Math.min(Math.max(progress, 0), 1)) ** 3;
  }

  getInterpolation(value: number, values: number[]) {
    const canvas = this.canvas;
    const settings = this.getSettings();
    const max = Math.max(...values);
    const min = Math.min(...values);
    const top =
      settings.offset.top +
      settings.grid.offset.top +
      settings.grid.styles.borderWidth;
    const percent = (value - min) / (max - min || 1);
    const height =
      canvas.element.clientHeight -
      settings.offset.top -
      settings.grid.offset.top -
      settings.offset.bottom -
      settings.grid.offset.bottom -
      settings.grid.styles.borderWidth * 2;

    return top + height - height * percent;
  }

  getValues(): number[] {
    const data = this.getData();
    const { initialValue } = this.getSettings().data;
    const acc = Number.isFinite(initialValue) ? [initialValue] : [];

    return data.datasets.reduce(
      (acc, dataset) => [...acc, ...dataset.values.map((value) => value.value)],
      acc
    );
  }

  datasets() {
    const data = this.getData();
    const settings = this.getSettings();

    if (!settings.data.enabled) {
      return;
    }

    this.drawColumn();
    data.datasets.forEach((dataset) => {
      this.draw?.[dataset.type]?.(dataset);
    });
  }

  drawColumn() {
    const { context, element } = this.canvas;
    const { data, labels, offset } = this.getSettings();
    const [dataset] = this.getData().datasets;

    if (!data.column.enabled || !dataset) {
      return;
    }

    dataset.values
      .filter((value) => value.state)
      .forEach(({ area, state }) => {
        context.save();
        context.globalAlpha = data.column.opacity * state;
        context.fillStyle = labels.styles.color;
        context.fillRect(
          area.xStart,
          offset.top,
          area.xEnd - area.xStart,
          element.clientHeight - offset.top - offset.bottom
        );
        context.restore();
      });
  }

  drawBar({
    x,
    width,
    y,
    y0,
    color,
  }: {
    x: number;
    width: number;
    y: number;
    y0: number;
    color: string;
  }) {
    const { context } = this.canvas;
    const { gradient, radius } = this.getSettings().data.bar;
    const corner = Math.min(radius, width / 2, Math.abs(y0 - y));
    const cornerY = y <= y0 ? y + corner : y - corner;

    if (gradient.enabled) {
      const fill = context.createLinearGradient(0, y, 0, y0);

      fill.addColorStop(0, color);
      fill.addColorStop(1, getTransparent(color, gradient.opacity));
      context.fillStyle = fill;
    } else {
      context.fillStyle = color;
    }

    context.beginPath();
    context.moveTo(x, y0);
    context.lineTo(x, cornerY);
    context.arcTo(x, y, x + corner, y, corner);
    context.lineTo(x + width - corner, y);
    context.arcTo(x + width, y, x + width, cornerY, corner);
    context.lineTo(x + width, y0);
    context.fill();
  }

  drawLine({ values, color, smooth }: TDataset) {
    const { context } = this.canvas;
    const { area, glow, styles } = this.getSettings().data.line;
    const scale = this.getValues();
    const base = this.getInterpolation(
      Math.min(Math.max(0, Math.min(...scale)), Math.max(...scale)),
      scale
    );

    context.save();
    context.strokeStyle = color;
    context.lineWidth = styles.lineWidth;
    context.lineJoin = 'round';

    if (glow.enabled) {
      context.shadowColor = color;
      context.shadowBlur = glow.blur;
    }

    if (smooth) {
      context.drawLineCurve(values.map(({ x, y }) => ({ x, y })));
    } else {
      context.beginPath();
      values.forEach(({ x, y }) => context.lineTo(x, y));
      context.stroke();
    }

    if (area.enabled) {
      const top = Math.min(...values.map(({ y }) => y));
      const fill = context.createLinearGradient(0, top, 0, base);

      fill.addColorStop(0, getTransparent(color, area.opacity));
      fill.addColorStop(1, getTransparent(color, 0));
      context.shadowColor = 'transparent';
      context.fillStyle = fill;
      context.lineTo(values[values.length - 1].x, base);
      context.lineTo(values[0].x, base);
      context.closePath();
      context.fill();
    }

    context.restore();
  }

  drawDots(
    { type, values, color }: TDataset,
    visibleEnd: number
  ) {
    const { context } = this.canvas;
    const { data, view } = this.getSettings();
    const { hollow, hover, width } = data.line.dots;
    const isHollow = hollow && type === 'line';

    context.save();
    context.lineWidth = 2;
    context.fillStyle = isHollow ? view.styles.background : color;
    context.strokeStyle = isHollow ? color : view.styles.background;

    values.forEach(({ x, y, state }) => {
      const radius = width + (hover.enabled ? hover.width * state : 0);
      const appearance = Math.min((visibleEnd - x) / dotAppearanceDistance, 1);

      if (appearance <= 0) {
        return;
      }

      context.beginPath();
      context.arc(x, y, radius * appearance, 0, 2 * Math.PI);
      context.fill();
      context.stroke();
    });

    context.restore();
  }

  draw = {
    bar: (dataset: TDataset) => {
      const canvas = this.canvas;
      const settings = this.getSettings();
      const barRect = this.getRect('bar');
      const viewRect = this.getRect('view');
      const drawStart = barRect.left;
      const partWidth = barRect.width / dataset.values.length;

      dataset.values.forEach((value, index) => {
        value.first = !index;
        value.last = index === dataset.values.length - 1;

        const color = colorChangeTone(
          dataset.color,
          settings.data.bar?.hover?.enabled
            ? settings.data.bar.hover.value * value.state
            : 1
        );

        const barWidth = Math.max(
          (partWidth - settings.data.bar.offset) / dataset.sameCount,
          0
        );
        const x =
          drawStart +
          settings.data.bar.offset / 2 +
          partWidth * index +
          barWidth * dataset.sameIndex;

        const y = this.getInterpolation(
          value.value * this.getEntrance(index, dataset.values.length),
          this.getValues()
        );
        const y0 = this.getInterpolation(0, this.getValues());

        value.area = {
          xStart: value.first ? viewRect.left : drawStart + partWidth * index,
          yStart: barRect.top,
          xEnd: value.last
            ? canvas.element.clientWidth - viewRect.right
            : drawStart +
              partWidth * index +
              barWidth * dataset.sameCount +
              settings.data.bar.offset,
          yEnd: barRect.top + barRect.height,
        };

        this.checkIsHovered(value);

        this.drawBar({ x, width: barWidth, y, y0, color });
      });
    },
    line: (dataset: TDataset) => {
      const canvas = this.canvas;
      const settings = this.getSettings();
      const drawRect = this.getRect('line');
      const viewRect = this.getRect('view');
      const drawStart = drawRect.left;
      const partWidth =
        drawRect.width /
        (dataset.values.length === 1 ? 1 : dataset.values.length - 1);

      dataset.values.forEach((value, index) => {
        let x = drawStart + partWidth * index,
          y = this.getInterpolation(value.value, this.getValues());
        value.x = x;
        value.y = y;
        value.first = !index;
        value.last = index === dataset.values.length - 1;
        value.area = {
          xStart: value.first ? viewRect.left : x - partWidth / 2,
          yStart: drawRect.top,
          xEnd: value.last
            ? canvas.element.clientWidth - viewRect.right
            : x + partWidth / 2,
          yEnd: drawRect.top + drawRect.height,
        };
        this.checkIsHovered(value);
      });

      canvas.context.save();

      const progress = Math.min(
        1 - (1 - this.state.loading) ** 2,
        settings.data.line.progress
      );

      const visibleEnd =
        progress < 1
          ? drawStart + drawRect.width * progress
          : canvas.element.clientWidth;

      if (progress < 1) {
        canvas.context.beginPath();
        canvas.context.rect(0, 0, visibleEnd, canvas.element.clientHeight);
        canvas.context.clip();
      }

      if (dataset.type === 'line') {
        this.drawLine(dataset);
      }

      canvas.context.restore();

      if (dataset.type === 'dot' || settings.data.line?.dots?.enabled) {
        this.drawDots(dataset, visibleEnd);
      }
    },
    dot: (dataset: TDataset) => this.draw.line(dataset),
  };

  getRect(type: 'view' | 'grid' | 'bar' | 'line') {
    const canvas = this.canvas;
    const settings = this.getSettings();
    const { offset, grid, data } = settings;
    const { element } = canvas;

    const viewRect = {
      top: offset.top + grid.styles.borderWidth,
      left: offset.left + grid.styles.borderWidth,
      right: offset.right + grid.styles.borderWidth,
      bottom: offset.bottom - grid.styles.borderWidth,
      width:
        element.clientWidth -
        offset.left -
        offset.right -
        grid.styles.borderWidth * 2,
      height:
        element.clientHeight -
        offset.top -
        offset.bottom -
        grid.styles.borderWidth * 2,
    };
    const gridRect = {
      top: viewRect.top + grid.offset.top,
      left: viewRect.left + grid.offset.left,
      right: viewRect.right + grid.offset.right,
      bottom: viewRect.bottom - grid.offset.bottom,
      width: viewRect.width - grid.offset.left - grid.offset.right,
      height: viewRect.height - grid.offset.top - grid.offset.bottom,
    };
    const barRect = gridRect;
    const lineRect = {
      ...gridRect,
      left: gridRect.left + data.line.offset.left,
      right: gridRect.right + data.line.offset.right,
      width: gridRect.width - data.line.offset.left - data.line.offset.right,
    };
    const rects = {
      view: viewRect,
      grid: gridRect,
      bar: barRect,
      line: lineRect,
    };

    return rects[type];
  }

  checkIsHovered(item: TValue) {
    const cursor = this.cursor;

    item.hovered =
      cursor.x >= item.area.xStart &&
      cursor.x < item.area.xEnd &&
      cursor.y >= item.area.yStart &&
      cursor.y < item.area.yEnd;

    super.hover({
      item,
      isHovered: item.hovered,
    });

    return item.hovered;
  }

  tooltip() {
    const settings = this.getSettings();
    const data = this.getData();

    const hovered = data.datasets.reduce<TValue[]>((acc, dataset) => {
      const items = dataset.values.filter((value) => value.hovered);

      return [...acc, ...items];
    }, []);

    if (!hovered.length) {
      return;
    }

    const index = hovered[hovered.length - 1].index;

    const label = data.labels[index];

    super.tooltip({
      title: {
        value: label?.value || '',
      },
      panels: hovered.map((panel) => ({
        colorPanel: {
          color: panel.color,
        },
        texts: [
          {
            value: 'Value: ' + panel.value.toFixed(settings.data.digits),
          },
        ],
        footer: {
          text: panel.name,
        },
      })),
    });
  }

  render(props: { by: ERenderBy }) {
    this.scheduleRender(props, () => {
      this.alignLineToBars();
      this.grid();
      this.labels();
      this.datasets();
      this.values();
      this.tooltip();
    });
  }
}
