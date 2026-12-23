import {
  colorChangeTone,
  deepMerge,
  generateRandomColor,
  getHex,
} from '../../common';
import Chart from '../';
import { lineHeightCoefficient } from '../constants';
import { ERenderBy, EType, TProps } from '../types';
import settings from './settings';

type TData = Array<{
  value: number;
  label: string;
  color?: string;
}>;

type TPreparedData = Array<{
  value: number;
  label: string;
  color: string;
  state?: number;
  hovered?: boolean;
}>;

type TStep = {
  item: TPreparedData[number];
  left: number;
  right: number;
  center: number;
  flatStart: number;
  flatEnd: number;
  height: number;
  progress: number;
  hover: number;
};

const flatShare = 0.4;
const shadowHoverGrowth = 0.4;
const columnHoverOpacity = 0.06;
const entranceStagger = 0.6;
const minStepHeight = 2;
const maxPaddingShare = 0.1;
const headerGap = 16;

const getShare = (value: number, total: number) => {
  const percent = total ? (value / total) * 100 : 0;

  return `${Number(percent.toFixed(percent < 10 ? 1 : 0))}%`;
};

export default class Funnel extends Chart {
  constructor(props: TProps) {
    super({
      ...props,
      type: EType.FUNNEL,
      settings: deepMerge(structuredClone(settings), props.settings || {}),
    });
  }

  prepareData(data: TData = []): TPreparedData {
    return data.map((item) => ({
      ...item,
      color: getHex(item.color) || generateRandomColor(),
    }));
  }

  getData() {
    return this.data as TPreparedData;
  }

  getLineHeight({ enabled, styles }: { enabled: boolean; styles: any }) {
    return enabled ? styles.fontSize * lineHeightCoefficient : 0;
  }

  getRect() {
    const { element } = this.canvas;
    const { offset, padding, label, value } = this.getSettings();
    const textHeight = this.getLineHeight(label) + this.getLineHeight(value);
    const headerHeight = textHeight && textHeight + headerGap;
    const columnBottom = element.clientHeight - offset.bottom;
    const headerTop = offset.top + padding.top;
    const top = headerTop + headerHeight;
    const bottom = columnBottom - padding.bottom;

    return {
      left: offset.left,
      right: element.clientWidth - offset.right,
      width: element.clientWidth - offset.left - offset.right,
      columnTop: offset.top,
      columnBottom,
      headerTop,
      height: Math.max(bottom - top, 0),
      center: (top + bottom) / 2,
    };
  }

  getEntrance(index: number) {
    const delay = (index / this.getData().length) * entranceStagger;
    const progress = this.state.loading * (1 + entranceStagger) - delay;

    return 1 - (1 - Math.min(Math.max(progress, 0), 1)) ** 3;
  }

  getShadow() {
    const { enabled, count, size, opacity } = this.getSettings().area.shadow;

    return { count: enabled ? count : 0, growth: size / 100, opacity };
  }

  getSteps(): TStep[] {
    const { hover } = this.getSettings();
    const shadow = this.getShadow();
    const data = this.getData();
    const rect = this.getRect();
    const max = Math.max(...data.map((item) => item.value)) || 1;
    const maxHeight =
      rect.height /
      (1 + shadow.growth * (1 + shadowHoverGrowth) * shadow.count);
    const width = rect.width / data.length;

    return data.map((item, index) => {
      const left = rect.left + width * index;
      const center = left + width / 2;
      const progress = this.getEntrance(index);

      return {
        item,
        left,
        right: left + width,
        center,
        flatStart: center - (width * flatShare) / 2,
        flatEnd: center + (width * flatShare) / 2,
        height:
          Math.max((item.value / max) * maxHeight, minStepHeight) * progress,
        progress,
        hover: hover.enabled ? item.state || 0 : 0,
      };
    });
  }

  updateHover(steps: TStep[]) {
    const { cursor } = this;
    const { columnTop, columnBottom } = this.getRect();

    steps.forEach(({ item, left, right }) => {
      item.hovered =
        cursor.x > left &&
        cursor.x <= right &&
        cursor.y > columnTop &&
        cursor.y <= columnBottom;

      this.hover({ item, isHovered: item.hovered });
    });
  }

  getFill(steps: TStep[]) {
    const { area, hover } = this.getSettings();
    const rect = this.getRect();
    const gradient = this.canvas.context.createLinearGradient(
      rect.left,
      0,
      rect.right,
      0
    );

    steps.forEach((step) => {
      const color = colorChangeTone(step.item.color, hover.value * step.hover);
      const edges = area.gradient
        ? [step.flatStart, step.flatEnd]
        : [step.left, step.right];

      edges.forEach((x) =>
        gradient.addColorStop(
          Math.min(Math.max((x - rect.left) / rect.width, 0), 1),
          color
        )
      );
    });

    return gradient;
  }

  drawEdge(points: Array<{ x: number; y: number }>) {
    const { context } = this.canvas;
    const { area } = this.getSettings();

    points.forEach((point, index) => {
      const previous = points[index - 1];

      if (area.smooth && previous) {
        const middle = (previous.x + point.x) / 2;

        context.bezierCurveTo(
          middle,
          previous.y,
          middle,
          point.y,
          point.x,
          point.y
        );
      } else {
        context.lineTo(point.x, point.y);
      }
    });
  }

  drawLayer(steps: TStep[], layer: number) {
    const { context } = this.canvas;
    const rect = this.getRect();
    const shadow = this.getShadow();
    const outline = steps
      .map((step, index) => {
        const growth = shadow.growth * (1 + shadowHoverGrowth * step.hover);
        const half = (step.height * (1 + growth * layer)) / 2;

        return [
          { x: index ? step.flatStart : rect.left, half },
          { x: index < steps.length - 1 ? step.flatEnd : rect.right, half },
        ];
      })
      .reduce((points, edges) => [...points, ...edges], []);

    context.beginPath();
    this.drawEdge(
      outline.map(({ x, half }) => ({ x, y: rect.center - half }))
    );
    this.drawEdge(
      outline.map(({ x, half }) => ({ x, y: rect.center + half })).reverse()
    );
    context.closePath();
    context.fill();
  }

  drawArea(steps: TStep[]) {
    const { context } = this.canvas;
    const shadow = this.getShadow();

    context.save();
    context.fillStyle = this.getFill(steps);

    for (let layer = shadow.count; layer >= 0; layer--) {
      context.globalAlpha = layer ? shadow.opacity / layer : 1;
      this.drawLayer(steps, layer);
    }

    context.restore();
  }

  drawColumns(steps: TStep[]) {
    const { context } = this.canvas;
    const { divider } = this.getSettings();
    const { columnTop, columnBottom } = this.getRect();
    const height = columnBottom - columnTop;

    steps.forEach(({ item, left, right, hover }, index) => {
      context.save();
      context.globalAlpha = columnHoverOpacity * hover;
      context.fillStyle = item.color;
      context.fillRect(left, columnTop, right - left, height);
      context.restore();

      if (divider.enabled && index) {
        context.fillStyle = divider.styles.color;
        context.fillRect(
          left - divider.styles.width / 2,
          columnTop,
          divider.styles.width,
          height
        );
      }
    });
  }

  getFittedText(text: string, width: number) {
    const { context } = this.canvas;

    if (context.measureText(text).width <= width) {
      return text;
    }

    let length = text.length;

    while (
      length > 1 &&
      context.measureText(text.slice(0, length) + '...').width > width
    ) {
      length--;
    }

    return text.slice(0, length) + '...';
  }

  getHeaderBox({ left, right }: TStep) {
    const { padding } = this.getSettings();
    const maxPadding = (right - left) * maxPaddingShare;
    const x = left + Math.min(padding.left, maxPadding);

    return { x, width: right - x - Math.min(padding.right, maxPadding) };
  }

  getValueFontSize(steps: TStep[]) {
    const { context } = this.canvas;
    const { fontSize } = this.getSettings().value.styles;

    context.font = `bold ${fontSize}px arial`;

    return steps.reduce((size, step) => {
      const { width } = this.getHeaderBox(step);
      const textWidth = context.measureText(String(step.item.value)).width;

      return Math.min(size, (fontSize * width) / textWidth);
    }, fontSize);
  }

  drawHeaders(steps: TStep[]) {
    const { context } = this.canvas;
    const { label, value } = this.getSettings();
    const { headerTop } = this.getRect();
    const labelHeight = this.getLineHeight(label);
    const valueFontSize = this.getValueFontSize(steps);

    context.save();
    context.textAlign = 'left';
    context.textBaseline = 'top';

    steps.forEach((step) => {
      const { item, progress } = step;
      const { x, width } = this.getHeaderBox(step);

      context.globalAlpha = progress;

      if (label.enabled) {
        context.font = `${label.styles.fontSize}px arial`;
        context.fillStyle = label.styles.color;
        context.fillText(this.getFittedText(item.label, width), x, headerTop);
      }

      if (value.enabled) {
        const current =
          progress < 1 ? Math.round(item.value * progress) : item.value;

        context.font = `bold ${valueFontSize}px arial`;
        context.fillStyle = value.styles.color;
        context.fillText(String(current), x, headerTop + labelHeight);
      }
    });

    context.restore();
  }

  drawPercents(steps: TStep[]) {
    const { context } = this.canvas;
    const { label, percent } = this.getSettings();
    const shadow = this.getShadow();
    const { center } = this.getRect();
    const { fontSize, color } = percent.styles;

    if (!percent.enabled) {
      return;
    }

    context.save();
    context.font = `bold ${fontSize}px arial`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    steps.forEach((step) => {
      const isInside = step.height >= fontSize * 1.6;
      const outerHalf = (step.height * (1 + shadow.growth * shadow.count)) / 2;

      context.globalAlpha = step.progress;
      context.fillStyle = isInside ? color : label.styles.color;
      context.fillText(
        getShare(step.item.value, steps[0].item.value),
        step.center,
        isInside ? center : center + outerHalf + fontSize
      );
    });

    context.restore();
  }

  tooltip() {
    const data = this.getData();
    const index = data.findIndex((item) => item.hovered);

    if (index < 0) {
      return;
    }

    const { label, value, color } = data[index];
    const previous = data[index - 1];

    super.tooltip({
      title: { value: label },
      panels: [
        {
          colorPanel: { color },
          texts: [
            { value: `Value: ${value}` },
            ...(previous
              ? [
                  { value: `Of the first step: ${getShare(value, data[0].value)}` },
                  { value: `Of the previous step: ${getShare(value, previous.value)}` },
                ]
              : []),
          ],
        },
      ],
    });
  }

  funnel() {
    if (!this.getData().length) {
      return;
    }

    const steps = this.getSteps();

    this.updateHover(steps);
    this.drawColumns(steps);
    this.drawArea(steps);
    this.drawHeaders(steps);
    this.drawPercents(steps);
  }

  render(props: { by: ERenderBy }) {
    this.scheduleRender(props, () => {
      this.funnel();
      this.tooltip();
    });
  }
}
