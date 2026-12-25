import { range } from '../Random/range';

type TScrambleOptions = {
  text?: string;
  glyphs?: string;
  characterDelay?: number;
  frameDelay?: number;
};

const defaultGlyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/\\[]{}#$%&*+=-_';

const getScrambled = (
  characters: string[],
  glyphs: string[],
  revealedCount: number
) =>
  characters
    .map((character, index) =>
      index < revealedCount || /\s/.test(character)
        ? character
        : glyphs[range(0, glyphs.length - 1)]
    )
    .join('');

export const scramble = (
  element: Element,
  {
    text = element.textContent || '',
    glyphs = defaultGlyphs,
    characterDelay = 55,
    frameDelay = 40,
  }: TScrambleOptions = {}
) => {
  const characters = [...text];
  const glyphList = [...glyphs];
  const animation = { id: 0, startedAt: 0, renderedAt: 0, running: true };

  const stop = () => {
    if (!animation.running) {
      return;
    }

    animation.running = false;
    cancelAnimationFrame(animation.id);
    element.textContent = text;
  };

  const render = (now: number) => {
    animation.startedAt = animation.startedAt || now;

    const revealedCount = Math.floor(
      (now - animation.startedAt) / characterDelay
    );

    if (revealedCount >= characters.length) {
      stop();
      return;
    }

    if (now - animation.renderedAt >= frameDelay) {
      animation.renderedAt = now;
      element.textContent = getScrambled(characters, glyphList, revealedCount);
    }

    animation.id = requestAnimationFrame(render);
  };

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    stop();
  } else {
    animation.id = requestAnimationFrame(render);
  }

  return stop;
};
