import * as Burlak from '../../package';

import {
  createButton,
  createDemo,
  createElement,
  createExamples,
  createRow,
  createSection,
  createToggle,
} from '../components';
import { calendarExamples } from '../examples';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const createMonth = () => {
  const now = new Date();
  const state = {
    date: new Date(now.getFullYear(), now.getMonth()),
    weekStartFromSunday: false,
  };
  const title = createElement('span', 'calendar-title');
  const calendar = createElement('div', 'calendar');

  const render = () => {
    const days = Burlak.Date.getMonth({
      year: state.date.getFullYear(),
      month: state.date.getMonth(),
      weekStartFromSunday: state.weekStartFromSunday,
    });
    const names = state.weekStartFromSunday
      ? [weekdays[6], ...weekdays.slice(0, 6)]
      : weekdays;

    title.textContent = state.date.toLocaleDateString('en', {
      month: 'long',
      year: 'numeric',
    });
    calendar.replaceChildren(
      ...names.map((name) => createElement('span', 'is-weekday', [name])),
      ...days.map((day) =>
        createElement(
          'span',
          [!day.current && 'is-outside', day.today && 'is-today']
            .filter(Boolean)
            .join(' '),
          [String(day.day)]
        )
      )
    );
  };

  const shiftMonth = (shift: number) => {
    state.date = new Date(
      state.date.getFullYear(),
      state.date.getMonth() + shift
    );
    render();
  };

  render();

  return createDemo({
    id: 'date-get-month',
    title: 'Date.getMonth',
    description:
      'Days of a month padded to whole weeks. Each day knows whether it is today and which month it belongs to.',
    children: [
      createRow(
        title,
        createToggle('Week starts on Sunday', false, (checked) => {
          state.weekStartFromSunday = checked;
          render();
        }),
        createButton('Previous', () => shiftMonth(-1)),
        createButton('Next', () => shiftMonth(1))
      ),
      calendar,
      createExamples(calendarExamples).element,
    ],
  });
};

export const createCalendar = () =>
  createSection({
    id: 'calendar',
    title: 'Calendar',
    lead: 'A month as plain data. Draw it with any markup, the dates are already in place.',
    demos: [createMonth()],
  });
