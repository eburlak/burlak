import * as Burlak from '../package';

const tokenPattern =
  /(\/\/.*)|('[^'\n]*')|\b(import|export|default|from|const|new|await|if|else|return|true|false|null|undefined)\b|\b(\d[\d_.]*)\b/g;

const tokenNames = ['comment', 'string', 'keyword', 'number'];

export const getHighlighted = (code: string) =>
  code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(tokenPattern, (token, ...groups) => {
      const name = tokenNames[groups.findIndex(Boolean)];

      return `<span class="token-${name}">${token}</span>`;
    });

export const getLiteral = (value: unknown) =>
  JSON.stringify(value, null, 2)
    .replace(/"([a-zA-Z]\w*)":/g, '$1:')
    .replace(/"/g, "'");

export const getReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);

    return true;
  } catch {
    return false;
  }
};

export const whenVisible = (element: Element, callback: () => void) => {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        callback();
      }
    },
    { rootMargin: '0px 0px -60px 0px' }
  );

  observer.observe(element);
};

export const watchScramble = (element: HTMLElement, initialText: string) => {
  const scramble = { text: initialText, stop: () => {} };

  const play = () => {
    scramble.stop();
    scramble.stop = Burlak.Text.scramble(element, { text: scramble.text });
  };

  new IntersectionObserver(
    (entries) => {
      if (entries[entries.length - 1].isIntersecting) {
        play();
      } else {
        scramble.stop();
      }
    },
    { rootMargin: '0px 0px -100px 0px' }
  ).observe(element);

  return (text: string) => {
    scramble.text = text;
    play();
  };
};
