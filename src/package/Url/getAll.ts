export const getAll = (url = window.location.href) => {
  const params: Record<string, string> = {};

  Array.from(new URLSearchParams(new URL(url).search)).forEach(
    ([key, value]) => {
      params[encodeURIComponent(key)] = encodeURIComponent(value);
    }
  );

  return params;
};
