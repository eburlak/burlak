export const monthCount = 12;

const orders = [58, 70, 54, 68, 92, 84, 72, 98, 116, 100, 106, 126];
const revenue = [42, 50, 45, 61, 70, 66, 82, 94, 88, 104, 112, 121];

const channels = [
  { label: 'Search', color: '#3b82f6', from: 24, to: 46 },
  { label: 'Direct', color: '#8b5cf6', from: 20, to: 26 },
  { label: 'Social', color: '#06b6d4', from: 40, to: 14 },
  { label: 'Email', color: '#ec4899', from: 16, to: 14 },
];

const plans = [
  { label: 'Pro', color: '#3b82f6', from: 18, to: 48 },
  { label: 'Team', color: '#8b5cf6', from: 8, to: 30 },
  { label: 'Free', color: '#06b6d4', from: 74, to: 22 },
];

const steps = [
  { label: 'Visits', color: '#3b82f6', from: 2400, to: 5200 },
  { label: 'Sign-ups', color: '#6366f1', from: 1100, to: 3700 },
  { label: 'Trials', color: '#8b5cf6', from: 620, to: 2300 },
  { label: 'Paid', color: '#ec4899', from: 210, to: 1480 },
];

const skills = {
  labels: ['Speed', 'Reach', 'Quality', 'Loyalty', 'Price'],
  target: [9, 9, 9, 9, 9],
  from: [3, 5, 6, 2, 8],
  to: [9, 8, 9, 8, 5],
};

const sway = 0.12;

const getBetween = (from: number, to: number, time: number, phase: number) => {
  const share = time / monthCount;
  const wave = Math.sin(time * 1.1 + phase * 2) * Math.sin(share * Math.PI);

  return from + (to - from) * share + Math.max(from, to) * sway * wave;
};

const getItems = (items: typeof channels, time: number) =>
  items.map(({ label, color, from, to }, index) => ({
    label,
    color,
    value: Math.round(getBetween(from, to, time, index) * 100) / 100,
  }));

const getPassedShare = (month: number, time: number) =>
  Math.min(Math.max(time - month, 0), 1);

export const getLineProgressAt = (time: number) =>
  Math.min(time / (monthCount - 0.5), 1);

export const getMonthAt = (time: number) =>
  Math.min(Math.floor(time), monthCount - 1);

export const getRevenueAt = (time: number) =>
  revenue.reduce(
    (total, value, month) => total + value * getPassedShare(month, time),
    0
  );

export const getYearAt = (time: number) => ({
  Combo: {
    labels: orders.map((_, month) =>
      new Date(2000, month).toLocaleDateString('en', { month: 'short' })
    ),
    datasets: [
      {
        name: 'Revenue',
        type: 'bar',
        color: '#3b82f6',
        values: revenue.map((value, month) => value * getPassedShare(month, time)),
      },
      {
        name: 'Orders',
        type: 'line',
        color: '#22d3ee',
        smooth: true,
        values: orders,
      },
    ],
  },
  Donut: getItems(channels, time),
  Radar: {
    labels: skills.labels,
    datasets: [
      { name: 'Target', color: '#64748b', values: skills.target },
      {
        name: 'Now',
        color: '#8b5cf6',
        values: skills.from.map((from, index) =>
          Math.min(getBetween(from, skills.to[index], time, index), 9)
        ),
      },
    ],
  },
  Funnel: getItems(steps, time).map((step) => ({
    ...step,
    value: Math.round(step.value),
  })),
  Pie: getItems(plans, time),
});
