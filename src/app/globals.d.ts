declare const VERSION: string;

interface Document {
  startViewTransition?: (update: () => Promise<void>) => {
    ready: Promise<void>;
  };
}

declare module '*.scss';
