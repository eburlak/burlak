import Chart from '../';
import {
  colorChangeTone,
  deepMerge,
  generateRandomColor,
} from '../../common';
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

export default class Boilerplate extends Chart {
  constructor(props: TProps) {
    super({
      ...props,
      type: EType.UNKNOWN,
      settings: deepMerge(structuredClone(settings), props.settings || {}),
    });
  }

  prepareData(data: TData = []): TPreparedData {
    return data.map((item) => ({
      ...item,
      color: item.color || generateRandomColor(),
    }));
  }

  getData = () => this.data as TPreparedData;

  getRect() {
    const { element } = this.canvas;
    const { offset } = this.getSettings();

    return {
      left: offset.left,
      top: offset.top,
      width: element.clientWidth - offset.left - offset.right,
      height: element.clientHeight - offset.top - offset.bottom,
    };
  }

  draw() {
    const { context } = this.canvas;
    const { cursor, state } = this;
    const settings = this.getSettings();
    const data = this.getData();
    const rect = this.getRect();
    const max = Math.max(...data.map((item) => item.value));
    const partWidth = rect.width / data.length;

    data.forEach((item, index) => {
      const width = partWidth - settings.data.gap;
      const height = (item.value / max) * rect.height * state.loading;
      const x = rect.left + partWidth * index + settings.data.gap / 2;
      const y = rect.top + rect.height - height;

      item.hovered =
        cursor.x >= x &&
        cursor.x < x + width &&
        cursor.y >= y &&
        cursor.y < y + height;

      this.hover({ item, isHovered: item.hovered });

      context.fillStyle = colorChangeTone(
        item.color,
        settings.data.hover.value * (item.state || 0)
      );
      context.fillRect(x, y, width, height);
    });
  }

  tooltip() {
    const hovered = this.getData().find((item) => item.hovered);

    if (!hovered) {
      return;
    }

    super.tooltip({
      title: { value: hovered.label },
      panels: [
        {
          colorPanel: { color: hovered.color },
          texts: [{ value: 'Value: ' + hovered.value }],
        },
      ],
    });
  }

  render(props: { by: ERenderBy }) {
    this.scheduleRender(props, () => {
      this.draw();
      this.tooltip();
    });
  }
}
