export const uid = (count = 4) =>
  new Array(count)
    .fill(null)
    .map(() => Math.random().toString(16).slice(2))
    .join('-');
