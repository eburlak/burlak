import {
  createDemo,
  createExamples,
  createLink,
  createSection,
} from '../components';
import { helperExamples } from '../examples';
import * as icons from '../icons';

export const createHelpers = (documentation: string) =>
  createSection({
    id: 'helpers',
    title: 'Helpers',
    lead: 'Small functions for everyday browser work. Take one or all of them, there is nothing to set up.',
    demos: [
      createDemo({
        id: 'helpers-examples',
        title: 'Thirteen helpers',
        description:
          'Dates, numbers, texts, cookies, addresses, requests and events. Pick a name to see how it is used.',
        children: [
          createExamples(helperExamples).element,
          createLink('All options', documentation, icons.arrowUpRight),
        ],
      }),
    ],
  });
