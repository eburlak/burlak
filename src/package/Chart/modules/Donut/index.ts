import Slice from '../Slice';
import { EType, TProps } from '../types';

export default class Donut extends Slice {
  constructor(props: TProps) {
    super({
      type: EType.DONUT,
      ...props,
    });
  }
}
