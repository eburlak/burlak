export type TPoint = { x: number; y: number };

export const deepMerge = (obj1: any, obj2: any): any => {
  for (var p in obj2) {
    try {
      if (obj2[p].constructor == Object) {
        obj1[p] = deepMerge(obj1[p], obj2[p]);
      } else {
        obj1[p] = obj2[p];
      }
    } catch (e) {
      obj1[p] = obj2[p];
    }
  }
  return obj1;
};

export const generateRandomColor = () => {
  var letters = '0123456789ABCDEF';
  var color = '#';
  for (var i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }
  return color;
};

export const getPointOnArc = (
  x: number,
  y: number,
  radius: number,
  angle: number
): TPoint => ({
  x: x + Math.cos(angle) * radius,
  y: y + Math.sin(angle) * radius,
});

export const colorChangeTone = (color: string, amount: number) => {
  const shift = Math.trunc(amount);

  return (
    '#' +
    color
      .replace(/^#/, '')
      .replace(/../g, (color) =>
        (
          '0' +
          Math.min(255, Math.max(0, parseInt(color, 16) + shift)).toString(16)
        ).slice(-2)
      )
  );
};

export const getHex = (color?: string) => {
  if (!color) {
    return null;
  }

  let result = color;

  if (result.length === 4 && result[0] === '#') {
    result = '#';

    for (let i = 1; i <= color.length - 1; i++) {
      result += color[i] + color[i];
    }
  }

  return result;
};

export const intersectionPolygon = ({
  x,
  y,
  polygon,
}: TPoint & { polygon: TPoint[] }) => {
  var inside = false;
  for (var i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    var xi = polygon[i].x,
      yi = polygon[i].y;
    var xj = polygon[j].x,
      yj = polygon[j].y;
    var intersect =
      yi > y != yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
};

export const getTransparent = (color: string, opacity: number) =>
  color +
  Math.round(Math.min(Math.max(opacity, 0), 1) * 255)
    .toString(16)
    .padStart(2, '0');
