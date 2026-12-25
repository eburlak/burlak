import { MILLESECONDS } from './constants';

type TUnit = keyof typeof MILLESECONDS;

export const getDifference = (
  start?: Date | null,
  end = new Date()
): Record<TUnit, number> | null => {
  if (!start) {
    return null;
  }

  const diff = +end - +start;

  return (Object.keys(MILLESECONDS) as TUnit[]).reduce((acc, key) => {
    acc[key] = Math.floor(diff / MILLESECONDS[key]);

    return acc;
  }, {} as Record<TUnit, number>);
};
