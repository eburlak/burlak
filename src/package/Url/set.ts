export const set = (props: {
  params: Record<string | number, string | number>;
  url?: string;
  pushState?: boolean;
}) => {
  const { url = window.location.href, params = {}, pushState = false } = props;
  const nextUrl = new URL(url);

  Object.entries(params).forEach(([key, value]) => {
    if (value === '') {
      nextUrl.searchParams.delete(key);
    } else {
      nextUrl.searchParams.set(key, value.toString());
    }
  });

  if (pushState) {
    window.history.pushState({}, '', nextUrl);
  }

  return nextUrl.href;
};
