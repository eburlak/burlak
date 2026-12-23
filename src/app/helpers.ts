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

const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/\\[]{}#$%&*+=-_';
const scrambleTiming = { frame: 40, character: 55 };

const getScrambled = (text: string, revealedCount: number) =>
  [...text]
    .map((character, index) =>
      index < revealedCount || character === ' '
        ? character
        : glyphs[Burlak.Random.range(0, glyphs.length - 1)]
    )
    .join('');

export const watchScramble = (element: HTMLElement, text: string) => {
  const frame = { id: 0, startedAt: 0, renderedAt: 0 };

  const render = (now: number) => {
    frame.startedAt = frame.startedAt || now;

    const revealedCount = Math.floor(
      (now - frame.startedAt) / scrambleTiming.character
    );

    if (revealedCount >= text.length) {
      element.textContent = text;
      return;
    }

    if (now - frame.renderedAt >= scrambleTiming.frame) {
      frame.renderedAt = now;
      element.textContent = getScrambled(text, revealedCount);
    }

    frame.id = requestAnimationFrame(render);
  };

  new IntersectionObserver(
    (entries) => {
      cancelAnimationFrame(frame.id);
      element.textContent = text;

      if (entries[entries.length - 1].isIntersecting && !getReducedMotion()) {
        Object.assign(frame, { startedAt: 0, renderedAt: 0 });
        frame.id = requestAnimationFrame(render);
      }
    },
    { rootMargin: '0px 0px -100px 0px' }
  ).observe(element);
};
