import './styles/index.scss';

import {
  createButton,
  createDisplay,
  createElement,
  createIcon,
  createLink,
  createScramble,
} from './components';
import { copy } from './helpers';
import { createYear } from './hero';
import * as icons from './icons';
import { createCalendar } from './sections/calendar';
import { createCharts } from './sections/charts';
import { createHelpers } from './sections/helpers';
import { getTheme, onThemeChange, switchTheme, TTheme } from './theme';

const installCommand = 'npm install burlak';
const copiedLabelDuration = 1600;
const activeTargetTop = 120;
const scrolledFrom = 16;

const links = {
  site: 'https://eburlak.vercel.app',
  github: 'https://github.com/eburlak/burlak',
  npm: 'https://www.npmjs.com/package/burlak',
};

const navigation = {
  'chart-combo': 'Combo',
  'chart-donut': 'Donut',
  'chart-pie': 'Pie',
  'chart-radar': 'Radar',
  'chart-funnel': 'Funnel',
  calendar: 'Calendar',
  helpers: 'Helpers',
};

const createThemeToggle = () => {
  const themes: Array<{ value: TTheme; icon: string }> = [
    { value: 'light', icon: icons.sun },
    { value: 'dark', icon: icons.moon },
  ];

  const buttons = themes.map(({ value, icon }) => {
    const button = createElement<HTMLButtonElement>(
      'button',
      '',
      [createIcon(icon)],
      { type: 'button', 'aria-label': `Switch to the ${value} theme` }
    );
    const renderPressed = () =>
      button.setAttribute('aria-pressed', String(getTheme() === value));

    button.addEventListener('click', () => switchTheme(value, button));
    onThemeChange(renderPressed);
    renderPressed();

    return button;
  });

  return createElement('div', 'theme-toggle', buttons);
};

const createHeader = () =>
  createElement('header', 'header', [
    createElement('div', 'header-inner', [
      createElement('a', 'brand', ['burlak'], { href: '#top' }),
      createElement('div', 'header-actions', [
        createElement(
          'nav',
          'nav',
          Object.entries(navigation).map(([id, label]) =>
            createElement('a', '', [label], { href: `#${id}` })
          )
        ),
        createThemeToggle(),
      ]),
    ]),
    createElement('span', 'scroll-progress', [], { 'aria-hidden': 'true' }),
  ]);

const createHero = () => {
  const install = createButton(installCommand, async (button) => {
    const copied = await copy(installCommand);

    button.textContent = copied ? 'Copied' : 'Select and copy manually';
    setTimeout(() => {
      button.textContent = installCommand;
    }, copiedLabelDuration);
  });

  install.className = 'install';
  install.title = 'Copy the command';

  return createElement('div', 'hero', [
    createElement('div', 'hero-details', [
      createElement('h1', '', [
        createScramble('Canvas charts'),
        createScramble('& browser helpers.'),
      ]),
      createElement('p', '', [
        'Zero dependencies. Move across the charts to travel through the year.',
      ]),
      createElement('div', 'hero-links', [
        install,
        createLink('GitHub', links.github, icons.github),
        createLink('npm', links.npm, icons.npm),
        createLink('Docs', `${links.github}#readme`, icons.arrowUpRight),
        createElement('span', 'version', [`v${VERSION}`]),
      ]),
    ]),
    createYear(),
  ]);
};

const createFinale = () => {
  const hint = createElement('span', 'finale-hint', ['Click to copy']);
  const command = createElement<HTMLButtonElement>(
    'button',
    'finale',
    [createDisplay('npm i burlak'), hint],
    { type: 'button' }
  );

  command.addEventListener('click', async () => {
    const copied = await copy(installCommand);

    hint.textContent = copied ? 'Copied, enjoy' : installCommand;
    setTimeout(() => {
      hint.textContent = 'Click to copy';
    }, copiedLabelDuration);
  });

  return command;
};

const createFooter = () =>
  createElement('footer', 'footer', [
    createElement('p', '', [
      `© ${new Date().getFullYear()} `,
      createElement('a', '', ['Evgeniy Burlak'], { href: links.site }),
    ]),
  ]);

const watchActiveTarget = () => {
  const anchors = [...document.querySelectorAll('.nav a')];
  const targets = [
    ...document.querySelectorAll(
      Object.keys(navigation)
        .map((id) => `#${id}`)
        .join(', ')
    ),
  ];

  const render = () => {
    const active = targets
      .filter((target) => target.getBoundingClientRect().top <= activeTargetTop)
      .pop();

    anchors.forEach((anchor) => {
      if (active && anchor.getAttribute('href') === `#${active.id}`) {
        anchor.setAttribute('aria-current', 'true');
      } else {
        anchor.removeAttribute('aria-current');
      }
    });
  };

  window.addEventListener('scroll', render, { passive: true });
  render();
};

const watchPageWidth = () => {
  const root = document.documentElement;

  new ResizeObserver(() =>
    root.style.setProperty('--page-width', `${root.clientWidth}px`)
  ).observe(root);
};

const watchScrolled = () => {
  const header = document.querySelector('.header');
  const render = () =>
    header?.classList.toggle('is-scrolled', window.scrollY > scrolledFrom);

  window.addEventListener('scroll', render, { passive: true });
  render();
};

document.body.id = 'top';
document.body.prepend(
  createHeader(),
  createElement('main', 'page', [
    createHero(),
    createCharts(),
    createCalendar(),
    createHelpers(`${links.github}#utilities`),
    createFinale(),
  ]),
  createFooter()
);

watchPageWidth();
watchActiveTarget();
watchScrolled();

if (location.hash) {
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
