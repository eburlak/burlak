export const create = (
  tag: string,
  props?: Record<string, string | number> | null,
  html?: string | null,
  children?: Element | Element[] | null
) => {
  const element = document.createElement(tag);

  Object.entries(props || {}).forEach(([name, value]) =>
    element.setAttribute(name, String(value))
  );

  if (html) {
    element.innerHTML = html;
  }

  if (children) {
    if (children instanceof Element) {
      element.appendChild(children);
    }
    if (children instanceof Array) {
      children.forEach((elem) => {
        elem instanceof Element && element.appendChild(elem);
      });
    }
  }

  return element;
};

export const remove = (element: Element) => element.remove();
