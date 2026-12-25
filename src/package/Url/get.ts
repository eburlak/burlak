import { getAll } from './getAll';

export const get = (key: string, url?: string): string | undefined =>
  getAll(url)[key];
