import * as Burlak from '../package';

import { TExample } from './examples';
import { copy, getHighlighted, watchScramble } from './helpers';

type TChild = Node | string;

export const createElement = <T extends HTMLElement = HTMLElement>(
  tag: string,
  className = '',
  children: TChild[] = [],
  attributes: Record<string, string> = {}
) => {
  const element = Burlak.DOM.create(
    tag,
    { ...(className && { class: className }), ...attributes },
    null,
    null
  ) as T;

  element.append(...children);

  return element;
};

export const createIcon = (icon: string) =>
  Burlak.DOM.create('span', { class: 'icon' }, icon, null) as HTMLElement;

export const createLink = (label: string, href: string, icon?: string) =>
  createElement(
    'a',
    'link',
    [...(icon ? [createIcon(icon)] : []), label],
    { href, target: '_blank', rel: 'noreferrer' }
  );

export const createButton = (
  label: string,
  onClick: (button: HTMLButtonElement) => void
) => {
  const button = createElement<HTMLButtonElement>('button', 'button', [label], {
    type: 'button',
  });

  button.addEventListener('click', () => onClick(button));

  return button;
};

export const createToggle = (
  label: string,
  checked: boolean,
  onChange: (checked: boolean) => void
) => {
  const input = createElement<HTMLInputElement>('input', '', [], {
    type: 'checkbox',
  });

  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));

  return createElement('label', 'toggle', [input, label]);
};

type TRange = {
  label: string;
  min: number;
  max: number;
  value: number;
  onInput: (value: number) => void;
};

export const createRange = ({ label, min, max, value, onInput }: TRange) => {
  const current = createElement('output', '', [String(value)]);
  const input = createElement<HTMLInputElement>('input', '', [], {
    type: 'range',
    min: String(min),
    max: String(max),
    value: String(value),
  });

  input.addEventListener('input', () => {
    current.textContent = input.value;
    onInput(Number(input.value));
  });

  return createElement('label', 'range', [label, input, current]);
};

export const createRow = (...children: TChild[]) =>
  createElement('div', 'row', children);

export const createCode = (code: string) => {
  const content = createElement('code');
  const element = createElement('pre', 'code', [content], { tabindex: '0' });
  const setCode = (nextCode: string) => {
    content.innerHTML = getHighlighted(nextCode);
  };

  setCode(code);

  return { element, setCode };
};

export const createExamples = (initialExamples: TExample[]) => {
  const examples = initialExamples.map((example) => ({ ...example }));
  const state = { index: 0 };
  const code = createCode(examples[0].code);

  const tabs = examples.map(({ label }, index) => {
    const tab = createElement<HTMLButtonElement>('button', '', [label], {
      type: 'button',
      'aria-pressed': String(index === 0),
    });

    tab.addEventListener('click', () => {
      state.index = index;
      code.setCode(examples[index].code);
      code.element.scrollTo(0, 0);
      tabs.forEach((other, otherIndex) =>
        other.setAttribute('aria-pressed', String(otherIndex === index))
      );
    });

    return tab;
  });

  const copyLabel = createCopyLabel({
    initial: 'Copy',
    copied: 'Copied',
    failed: 'Select manually',
  });
  const copyButton = createElement<HTMLButtonElement>(
    'button',
    'examples-copy',
    [copyLabel.element],
    { type: 'button' }
  );

  copyButton.addEventListener('click', () =>
    copyLabel.copyText(examples[state.index].code)
  );

  return {
    element: createElement('div', 'examples', [
      createElement('div', 'examples-header', [
        createElement('div', 'examples-tabs', tabs, {
          role: 'group',
          'aria-label': 'Code examples',
        }),
        copyButton,
      ]),
      code.element,
    ]),
    setCode: (index: number, nextCode: string) => {
      examples[index].code = nextCode;

      if (state.index === index) {
        code.setCode(nextCode);
      }
    },
  };
};

export const createChangeableScramble = (initialText: string) => {
  const label = createElement('span', 'visually-hidden', [initialText]);
  const animated = createElement('span', '', [initialText], {
    'aria-hidden': 'true',
  });
  const playScramble = watchScramble(animated, initialText);

  return {
    element: createElement('span', '', [label, animated]),
    setText: (text: string) => {
      label.textContent = text;
      playScramble(text);
    },
  };
};

type TCopyLabel = {
  initial: string;
  copied: string;
  failed: string;
};

const copiedLabelDuration = 1600;

export const createCopyLabel = ({ initial, copied, failed }: TCopyLabel) => {
  const label = createChangeableScramble(initial);
  const reset = { timeoutId: 0 };

  return {
    element: label.element,
    copyText: async (text: string) => {
      label.setText((await copy(text)) ? copied : failed);
      clearTimeout(reset.timeoutId);
      reset.timeoutId = window.setTimeout(
        () => label.setText(initial),
        copiedLabelDuration
      );
    },
  };
};

export const createScramble = (text: string) =>
  createChangeableScramble(text).element;

type TDemo = {
  id: string;
  title: string;
  description: string;
  children: TChild[];
};

export const createDemo = ({ id, title, description, children }: TDemo) =>
  createElement(
    'article',
    'demo',
    [
      createElement('h3', 'demo-title', [
        createElement('a', '', [createScramble(title)], { href: `#${id}` }),
      ]),
      createElement('p', 'demo-description', [description]),
      ...children,
    ],
    { id }
  );

export const createDisplay = (text: string) =>
  createElement('span', 'display', [
    createElement('span', 'visually-hidden', [text]),
    createElement(
      'span',
      'display-letters',
      [...text].map((letter, index) =>
        createElement('span', '', [letter], { style: `--index: ${index}` })
      ),
      { 'aria-hidden': 'true' }
    ),
  ]);

type TSection = {
  id: string;
  title: string;
  lead: string;
  demos: HTMLElement[];
};

export const createSection = ({ id, title, lead, demos }: TSection) =>
  createElement(
    'section',
    'section',
    [
      createElement('div', 'section-header', [
        createElement('h2', 'section-title', [createScramble(title)]),
      ]),
      createElement('p', 'section-lead', [lead]),
      createElement('div', 'section-content', demos),
    ],
    { id }
  );
