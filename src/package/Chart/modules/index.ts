import { deepMerge, colorChangeTone } from '../common';
import { lineHeightCoefficient } from './constants';
import settings from './settings';
import {
  ERenderBy,
  EType,
  THoverItem,
  TOnHover,
  TProps,
  TTooltip,
  TTooltipPanelLayout,
} from './types';

const visibleShareToStart = 0.15;
const loadingDuration = 900;
const hoverDuration = 125;
const cursorOutside = { x: -1, y: -1 };

export default class Chart {
  settings: TProps['settings'];
  type: EType;
  canvas: {
    element: TProps['element'];
    context: CanvasRenderingContext2D;
    valid: boolean;
  };
  cursor: { x: number; y: number };
  state: { loading: number };
  data: TProps['data'];
  onHover?: TOnHover;
  hovered: THoverItem[] = [];

  renderFrame = 0;
  renderAgain = false;
  requestedAt: AnimationTimeline['currentTime'] = null;
  hoverAnimatedAt = 0;
  loadingFrame = 0;
  destroyed = false;
  listenersController = new AbortController();
  visibilityObserver?: IntersectionObserver;

  constructor(props: TProps) {
    this.settings = deepMerge(structuredClone(settings), props.settings || {});

    this.type = props.type || EType.UNKNOWN;

    this.canvas = {
      element: props.element,
      context: props.element.getContext('2d') as CanvasRenderingContext2D,
      valid:
        props.element instanceof Element &&
        props.element.tagName.toLowerCase() === 'canvas',
    };

    this.cursor = cursorOutside;
    this.onHover = props.onHover;

    this.state = {
      loading: this.settings.animated ? 0 : 1,
    };

    this.data = this.prepareData(props.data);

    this.init();
  }

  prepareData(data: any): any {
    return data;
  }

  setSettings(value: TProps['settings'] = {}) {
    deepMerge(this.settings, value);

    this.render({
      by: ERenderBy.SET_SETTINGS,
    });
  }

  getSettings() {
    return this.settings;
  }

  setData(data: TProps['data']) {
    this.data = this.prepareData(data);

    this.render({
      by: ERenderBy.SET_DATA,
    });
  }

  getData() {
    return this.data;
  }

  ratio() {
    const canvas = this.canvas;
    const ratio = window.devicePixelRatio || 1;

    canvas.element.width = canvas.element.clientWidth * ratio;
    canvas.element.height = canvas.element.clientHeight * ratio;
    canvas.context.scale(ratio, ratio);
  }

  clear() {
    const canvas = this.canvas;

    canvas.context.clearRect(0, 0, canvas.element.width, canvas.element.height);
  }

  getDrawable() {
    const { clientWidth, clientHeight } = this.canvas.element;

    return clientWidth > 0 && clientHeight > 0;
  }

  scheduleRender(props: { by: ERenderBy }, paint: () => void) {
    const frameTime = document.timeline.currentTime;

    if (this.destroyed) {
      return;
    }

    if (this.renderFrame) {
      this.renderAgain = this.renderAgain || frameTime !== this.requestedAt;
      return;
    }

    this.requestedAt = frameTime;
    this.renderFrame = requestAnimationFrame(() => {
      const isRequestedAgain = this.renderAgain;

      this.renderFrame = 0;
      this.renderAgain = false;
      this.baseRender(props);

      if (this.getDrawable()) {
        paint();
      }

      if (isRequestedAgain) {
        this.render(props);
      }
    });
  }

  loading() {
    cancelAnimationFrame(this.loadingFrame);

    if (this.destroyed || this.state.loading >= 1) {
      return;
    }

    let previousAt = performance.now();

    const step = (now: number) => {
      const elapsed = Math.max(now - previousAt, 0);

      previousAt = now;
      this.state.loading = Math.min(
        this.state.loading + elapsed / loadingDuration,
        1
      );
      this.render({
        by: ERenderBy.LOADING,
      });

      if (this.state.loading < 1) {
        this.loadingFrame = requestAnimationFrame(step);
      }
    };

    this.loadingFrame = requestAnimationFrame(step);
  }

  listeners() {
    const canvas = this.canvas;
    const { signal } = this.listenersController;

    window.addEventListener(
      'resize',
      () => {
        this.render({
          by: ERenderBy.RESIZE,
        });
      },
      { signal }
    );

    canvas.element.addEventListener(
      'mousemove',
      (event) => {
        const position = canvas.element.getBoundingClientRect();
        const x = event.clientX - position.left;
        const y = event.clientY - position.top;

        this.cursor = {
          x,
          y,
        };

        this.render({
          by: ERenderBy.MOUSEMOVE,
        });
      },
      { signal }
    );

    canvas.element.addEventListener(
      'mouseout',
      () => {
        this.cursor = cursorOutside;

        this.render({
          by: ERenderBy.MOUSEOUT,
        });
      },
      { signal }
    );
  }

  destroy() {
    if (this.destroyed) {
      return;
    }

    this.destroyed = true;
    cancelAnimationFrame(this.renderFrame);
    cancelAnimationFrame(this.loadingFrame);
    this.listenersController.abort();
    this.visibilityObserver?.disconnect();
    this.clear();

    if (this.hovered.length) {
      this.hovered = [];
      this.onHover?.(null);
    }
  }

  getReplayed() {
    const { animated, replay } = this.getSettings();

    return animated && replay.enabled;
  }

  resetLoading() {
    cancelAnimationFrame(this.loadingFrame);
    this.state.loading = 0;
    this.render({
      by: ERenderBy.LOADING,
    });
  }

  watchVisibility() {
    this.visibilityObserver = new IntersectionObserver(
      (entries) => {
        const { isIntersecting, intersectionRatio } =
          entries[entries.length - 1];

        if (!isIntersecting && this.getReplayed()) {
          this.resetLoading();
        } else if (intersectionRatio >= visibleShareToStart) {
          this.loading();
        }

        if (isIntersecting && !this.canvas.element.width) {
          this.render({
            by: ERenderBy.RESIZE,
          });
        }
      },
      { threshold: [0, visibleShareToStart] }
    );
    this.visibilityObserver.observe(this.canvas.element);
  }

  init() {
    this.render({
      by: ERenderBy.INIT,
    });

    if (!this.getReplayed()) {
      this.loading();
    }

    this.watchVisibility();
    this.listeners();
  }

  tooltip(data: TTooltip = {}) {
    const canvas = this.canvas;
    const settings = this.getSettings();
    const cursor = this.cursor;

    if (!settings?.tooltip?.enabled) {
      return;
    }

    const x = data.x || cursor.x;
    const y = data.y || cursor.y;

    canvas.context.font =
      '100 ' + settings.tooltip.styles.fontSize + 'px arial';
    canvas.context.textAlign = 'left';
    canvas.context.textAlign = 'left';
    canvas.context.textBaseline = 'middle';

    const { styles } = settings.tooltip;

    const getLayout = () => {
      const title = {
        value: data.title?.value || '',
        width: 0,
        height: 0,
        x: 0,
        y: 0,
      };

      if (title.value) {
        title.width =
          canvas.context.measureText(title.value).width +
          styles.padding.left +
          styles.padding.right +
          styles.borderWidth;
        title.height =
          styles.padding.top * 2 +
          styles.fontSize * lineHeightCoefficient +
          styles.borderWidth / 2;
        title.x = styles.padding.left + styles.borderWidth / 2;
        title.y = title.height / 2 + styles.borderWidth / 2;
      }

      const panels: TTooltipPanelLayout[] = [];
      const getPanelsWidth = () =>
        panels.reduce((total, panel) => total + panel.width, 0);

      (data.panels || []).forEach(({ colorPanel, texts = [], footer }) => {
        const panel: TTooltipPanelLayout = {
          width: 0,
          height: 0,
          x: getPanelsWidth(),
          y: title.height,
          colorPanel: null,
          texts: [],
          footer: null,
        };

        const fitWidth = (value: string) => {
          panel.width = Math.max(
            panel.width,
            canvas.context.measureText(value).width + styles.borderWidth
          );
        };

        if (colorPanel?.color) {
          panel.colorPanel = {
            color: colorPanel.color,
            height: 3,
            x: styles.borderWidth / 2,
            y: 0,
          };
          panel.height += panel.colorPanel.height;
        }

        texts.forEach(({ value }, index) => {
          if (!value) {
            return;
          }

          const lineHeight = styles.fontSize * lineHeightCoefficient;
          const paddingTop = index === 0 ? styles.padding.top : 0;
          const paddingBottom =
            index === texts.length - 1 ? styles.padding.bottom : 0;

          fitWidth(value);
          panel.texts.push({
            value,
            x: styles.padding.left + styles.borderWidth / 2,
            y: panel.height + lineHeight / 2 + paddingTop,
          });
          panel.height += lineHeight + paddingTop + paddingBottom;
        });

        if (footer?.text) {
          const height =
            styles.padding.bottom + styles.fontSize * lineHeightCoefficient;

          fitWidth(footer.text);
          panel.footer = {
            value: footer.text,
            x: styles.padding.left + styles.borderWidth / 2,
            y: panel.height + height / 2 - styles.padding.bottom / 2,
          };
          panel.height += height + styles.borderWidth / 2;
        }

        panel.width += styles.padding.left + styles.padding.right;
        panels.push(panel);
      });

      const panelsWidth = getPanelsWidth();

      if (title.width > panelsWidth) {
        const evenWidth = title.width / panels.length;
        const narrowCount = panels.filter(
          (panel) => panel.width < evenWidth
        ).length;
        const oversizeWidth = panels.reduce(
          (total, panel) => total + Math.max(panel.width - evenWidth, 0),
          0
        );
        let nextX = 0;

        panels.forEach((panel) => {
          if (panel.width < evenWidth) {
            panel.width = evenWidth - oversizeWidth / narrowCount;
          }

          panel.x = nextX;
          nextX += panel.width;
        });
      }

      return {
        title,
        panels,
        width: Math.max(title.width, panelsWidth),
        height:
          title.height + Math.max(0, ...panels.map((panel) => panel.height)),
      };
    };

    const { title, panels, width, height } = getLayout();

    const center = x;
    let left = x - width / 2;
    let top = y - height - 10;
    let invert = false;

    if (top < settings.tooltip.styles.borderWidth) {
      invert = true;
      top = y + 10;
    }

    if (
      left + width + settings.tooltip.styles.borderWidth / 2 >
      canvas.element.clientWidth
    ) {
      left =
        canvas.element.clientWidth -
        width -
        settings.tooltip.styles.borderWidth / 2;
    }

    if (left < settings.tooltip.styles.borderWidth / 2) {
      left = settings.tooltip.styles.borderWidth / 2;
    }

    canvas.context.fillStyle = settings.tooltip.styles.background;
    canvas.context.strokeStyle =
      settings.tooltip.styles.borderWidth > 0
        ? settings.tooltip.styles.borderColor
        : 'transparent';
    canvas.context.lineWidth = settings.tooltip.styles.borderWidth;

    canvas.context.beginPath();
    canvas.context.roundRect(
      left,
      top,
      width,
      height,
      settings.tooltip.styles.borderRadius
    );
    canvas.context.closePath();
    canvas.context.fill();
    canvas.context.stroke();

    if (invert) {
      canvas.context.beginPath();
      canvas.context.moveTo(center - 5, top);
      canvas.context.lineTo(center, top - 5);
      canvas.context.lineTo(center + 5, top);
      canvas.context.fill();
      canvas.context.stroke();
      canvas.context.beginPath();
      canvas.context.moveTo(
        center - 5 + settings.tooltip.styles.borderWidth / 4,
        top + settings.tooltip.styles.borderWidth / 2
      );
      canvas.context.lineTo(
        center,
        top - 5 + settings.tooltip.styles.borderWidth / 1.5
      );
      canvas.context.lineTo(
        center + 5 - settings.tooltip.styles.borderWidth / 4,
        top + settings.tooltip.styles.borderWidth / 2
      );
      canvas.context.fill();
    } else {
      canvas.context.beginPath();
      canvas.context.moveTo(center - 5, top + height);
      canvas.context.lineTo(center, top + height + 5);
      canvas.context.lineTo(center + 5, top + height);
      canvas.context.fill();
      canvas.context.stroke();
      canvas.context.beginPath();
      canvas.context.moveTo(
        center - 5 + settings.tooltip.styles.borderWidth / 4,
        top + height - settings.tooltip.styles.borderWidth / 2
      );
      canvas.context.lineTo(
        center,
        top + height + 5 - settings.tooltip.styles.borderWidth / 1.5
      );
      canvas.context.lineTo(
        center + 5 - settings.tooltip.styles.borderWidth / 4,
        top + height - settings.tooltip.styles.borderWidth / 2
      );
      canvas.context.fill();
    }

    canvas.context.fillStyle = settings.tooltip.styles.color;
    if (title.value) {
      canvas.context.fillText(title.value, left + title.x, top + title.y);
    }

    panels.forEach(({ colorPanel, texts, footer, ...panel }) => {
      canvas.context.fillStyle = settings.tooltip.styles.color;

      if (colorPanel) {
        canvas.context.save();
        canvas.context.fillStyle = colorPanel.color;
        canvas.context.beginPath();
        canvas.context.rect(
          left + panel.x + colorPanel.x,
          top + panel.y + colorPanel.y,
          panel.width - settings.tooltip.styles.borderWidth,
          colorPanel.height
        );
        canvas.context.fill();
        canvas.context.restore();
      }

      texts.forEach((text) =>
        canvas.context.fillText(
          text.value,
          left + panel.x + text.x,
          top + panel.y + text.y
        )
      );

      if (footer) {
        canvas.context.fillStyle = colorChangeTone(
          settings.tooltip.styles.color,
          -50
        );
        canvas.context.fillText(
          footer.value,
          left + panel.x + footer.x,
          top + panel.y + footer.y
        );
      }
    });
  }

  background() {
    const canvas = this.canvas;
    const settings = this.getSettings();

    canvas.context.fillStyle = settings.view.styles.background;
    canvas.context.fillRect(0, 0, canvas.element.width, canvas.element.height);
  }

  getTooltip(_hovered: THoverItem[]): TTooltip {
    return {};
  }

  hover(items: THoverItem[]) {
    const hovered = items.filter((item) => item.hovered);

    this.animateHover(items);

    const tooltip = hovered.length ? this.getTooltip(hovered) : null;

    if (tooltip) {
      this.tooltip(tooltip);
    }

    const isChanged =
      hovered.length !== this.hovered.length ||
      hovered.some((item, index) => item !== this.hovered[index]);

    if (!isChanged) {
      return;
    }

    this.hovered = hovered;
    this.onHover?.(
      tooltip && {
        index: hovered[hovered.length - 1].index,
        label: tooltip.title?.value || '',
        items: hovered.map((item) => ({ ...item })),
      }
    );
  }

  animateHover(items: THoverItem[]) {
    const settings = this.getSettings();

    if (!settings?.data?.hover?.enabled) {
      return;
    }

    const moving = items.filter(
      (item) => (item.state || 0) !== (item.hovered ? 1 : 0)
    );

    if (!moving.length) {
      this.hoverAnimatedAt = 0;
      return;
    }

    const now = performance.now();
    const elapsed = now - (this.hoverAnimatedAt || now);
    const step = settings.animated ? elapsed / hoverDuration : 1;

    this.hoverAnimatedAt = now;

    moving.forEach((item) => {
      const state = item.state || 0;

      item.state = item.hovered
        ? Math.min(state + step, 1)
        : Math.max(state - step, 0);
    });

    this.render({
      by: ERenderBy.HOVER,
    });
  }

  baseRender(_props: { by: ERenderBy }) {
    this.ratio();
    this.clear();
    this.background();
  }

  render(props: { by: ERenderBy }) {
    this.baseRender(props);
  }
}
