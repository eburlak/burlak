type TName = string;
type TCallback = (...args: any[]) => void;

class Emitter {
  events: Record<TName, TCallback[]> = {};

  publish = (name: TName, ...args: unknown[]) => {
    if (!this.events[name]) {
      return;
    }

    this.events[name].forEach((callback) => callback(...args));
  };

  on = (name: TName, callback: TCallback) => {
    if (!this.events[name]) {
      this.events[name] = [];
    }

    this.events[name].push(callback);
  };

  off = (name: TName, callback: TCallback) => {
    if (!this.events[name]) {
      return;
    }
    this.events[name] = this.events[name].filter(
      (callbackInner) => callback !== callbackInner
    );
  };
}

export default Emitter;
