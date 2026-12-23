import * as Burlak from '../package';

import { getReducedMotion } from './helpers';

export type TTheme = 'light' | 'dark';

const cookie = { name: 'theme', days: 365 };
const canvasRepaintDelay = 40;
const root = document.documentElement;
const emitter = new Burlak.Emitter();

export const getTheme = () => root.dataset.theme as TTheme;

export const onThemeChange = (callback: () => void) =>
  emitter.on('change', callback);

const setTheme = (theme: TTheme) => {
  root.dataset.theme = theme;
  Burlak.Cookie.set(cookie.name, theme, cookie.days);
  emitter.publish('change');
};

export const switchTheme = (theme: TTheme, control: HTMLElement) => {
  if (theme === getTheme()) {
    return;
  }

  if (getReducedMotion() || !document.startViewTransition) {
    setTheme(theme);

    return;
  }

  const bounds = control.getBoundingClientRect();
  const x = ((bounds.left + bounds.width / 2) / window.innerWidth) * 100;
  const y = ((bounds.top + bounds.height / 2) / window.innerHeight) * 100;

  root.style.setProperty('--theme-switch-origin', `${x}% ${y}%`);

  const transition = document.startViewTransition(async () => {
    setTheme(theme);
    await new Promise((resolve) => setTimeout(resolve, canvasRepaintDelay));
  });

  transition.ready.catch(() => null);
};

export const getChartTheme = () => {
  const styles = getComputedStyle(root);
  const getColor = (name: string) => styles.getPropertyValue(name).trim();

  const getText = (name: string) => ({ styles: { color: getColor(name) } });
  const line = getColor('--edge');

  return {
    view: { styles: { background: getColor('--background') } },
    grid: { styles: { borderColor: line, borderWidth: 1 } },
    scheme: { styles: { color: line, width: 1 } },
    labels: getText('--muted-foreground'),
    values: getText('--muted-foreground'),
    label: getText('--muted-foreground'),
    value: getText('--foreground'),
    divider: { styles: { color: line } },
    texts: { center: getText('--foreground') },
  };
};
