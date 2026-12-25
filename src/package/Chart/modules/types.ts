export enum EType {
  UNKNOWN = 'UNKNOWN',
  COMBO = 'COMBO',
  PIE = 'PIE',
  DONUT = 'DONUT',
  RADAR = 'RADAR',
  FUNNEL = 'FUNNEL',
}

export enum ERenderBy {
  LOADING = 'LOADING',
  INIT = 'INIT',
  HOVER = 'HOVER',
  SET_SETTINGS = 'SET_SETTINGS',
  SET_DATA = 'SET_DATA',
  RESIZE = 'RESIZE',
  MOUSEMOVE = 'MOUSEMOVE',
  MOUSEOUT = 'MOUSEOUT',
}

export type THoverItem = {
  index: number;
  value: number;
  color: string;
  state?: number;
  hovered?: boolean;
};

export type TOnHover = (
  hover: { index: number; label: string; items: THoverItem[] } | null
) => void;

export type TProps = {
  element: HTMLCanvasElement;
  data: any;
  settings: any;
  type?: EType;
  onHover?: TOnHover;
};

export type TTooltip = {
  title?: { value?: string };
  panels?: Array<{
    colorPanel?: { color?: string };
    texts?: Array<{ value: string }>;
    footer?: { text?: string };
  }>;
  x?: number;
  y?: number;
};

type TTooltipText = { value: string; x: number; y: number };

export type TTooltipPanelLayout = {
  width: number;
  height: number;
  x: number;
  y: number;
  colorPanel: { color: string; height: number; x: number; y: number } | null;
  texts: TTooltipText[];
  footer: TTooltipText | null;
};
