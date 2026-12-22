/** Greys and hues that can be read in light and in dark: a canvas does not follow the theme by itself. */
const TEXT = '#8492a6';
const LINE = 'rgba(132, 146, 166, 0.25)';
export const COLORS = ['#10b981', '#0ea5e9', '#f59e0b', '#a78bfa'];

const legend = { labels: { color: TEXT, usePointStyle: true } };
const axis = { ticks: { color: TEXT }, grid: { color: LINE }, border: { display: false } };
export const ROUND = { maintainAspectRatio: false, plugins: { legend: { ...legend, position: 'bottom' } } };
export const AXES = { ...ROUND, scales: { x: { ...axis, grid: { display: false } }, y: axis } };
export const FROM_ZERO = { ...ROUND, scales: { x: { ...axis, grid: { display: false } }, y: { ...axis, beginAtZero: true } } };
export const RADIAL = { ...ROUND, scales: { r: { grid: { color: LINE }, angleLines: { color: LINE }, pointLabels: { color: TEXT }, ticks: { display: false } } } };
