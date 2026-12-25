export const range = (min = 0, max = 100) => {
  const low = Math.min(min, max);
  const high = Math.max(min, max);

  return Math.floor(Math.random() * (high - low + 1) + low);
};
