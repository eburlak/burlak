import Slice from '../Slice';
import { EType, TProps } from '../types';

export default class Pie extends Slice {
  constructor(props: TProps) {
    super({
      type: EType.PIE,
      ...props,
    });
  }
}
