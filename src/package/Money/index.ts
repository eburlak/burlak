export const format = (value?: string | number | null, delimiter = ' ') => {
  if (!value) {
    return '0';
  }

  return parseFloat(String(value))
    .toString()
    .replace(
      /\./.test(String(value))
        ? /(\d)(?=(?:\d{3})+\.)/g
        : /(\d)(?=(?:\d{3})+$)/g,
      '$1' + delimiter
    );
};
