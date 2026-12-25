import type { Contact, Route, Rule, Silence } from './model';
import { DAY, HOUR } from './noise';
import { OPENED } from './story';

/** What has to be watched, who hears about it, and what is kept quiet. */
const rule = (id: string, name: string, folder: string, query: string, more: Partial<Rule> & Pick<Rule, 'limit' | 'severity' | 'summary' | 'labels'>): Rule => ({ id, name, folder, query, unit: 'short', condition: 'above', upper: 0, hold: 5, board: null, paused: false, ...more });
const share = (service: string): string => `sum by (service) (rate(http_requests_total{service="${service}", code=~"5.."}[5m])) / sum by (service) (rate(http_requests_total{service="${service}"}[5m])) * 100`;

export const RULES: readonly Rule[] = [
  rule('pay-fail', 'Payments fail', 'shop', share('payments'), { limit: 5, unit: 'percent', hold: 2, severity: 'critical', labels: { team: 'payments' }, summary: '{{value}} of the payments fail', board: 'payments' }),
  rule('orders-fail', 'Orders fail', 'shop', share('orders'), { limit: 5, unit: 'percent', hold: 5, severity: 'critical', labels: { team: 'shop' }, summary: '{{value}} of the orders fail', board: 'shop' }),
  rule('queue', 'The waiting room is long', 'shop', 'queue_waiting', { limit: 6000, hold: 5, severity: 'warning', labels: { team: 'shop' }, summary: '{{value}} people are waiting', board: 'sale' }),
  rule('seats', 'Nearly sold out', 'shop', 'seats_left', { condition: 'below', limit: 150, hold: 0, severity: 'info', labels: { team: 'shop' }, summary: 'Only {{value}} seats left for {{event}}', board: 'shop' }),
  rule('slow', 'A service is slow', 'services', 'histogram_quantile(0.95, sum by (service, le) (rate(http_request_duration_seconds_bucket[5m])))', { limit: 1.6, unit: 'seconds', hold: 5, severity: 'warning', labels: { team: 'platform' }, summary: '{{service}} takes {{value}} for the slowest 5%', board: 'service' }),
  rule('mail', 'Mails stay behind', 'services', 'mails_unsent', { limit: 300, hold: 10, severity: 'warning', labels: { team: 'platform', service: 'mail' }, summary: '{{value}} mails still have to go out', board: 'sale' }),
  rule('disk', 'A disk is nearly full', 'machines', 'machine_disk_percent', { limit: 90, unit: 'percent', hold: 10, severity: 'warning', labels: { team: 'platform' }, summary: 'The disk of {{machine}} is {{value}} full', board: 'database' }),
  rule('connections', 'A database runs out of connections', 'machines', 'db_connections / db_connections_max * 100', { limit: 80, unit: 'percent', hold: 3, severity: 'critical', labels: { team: 'platform' }, summary: '{{machine}} uses {{value}} of its connections', board: 'database' }),
  rule('behind', 'db-2 is behind', 'machines', 'db_replica_behind_seconds', { limit: 5, unit: 'seconds', hold: 5, severity: 'warning', labels: { team: 'platform' }, summary: '{{machine}} is {{value}} behind db-1', board: 'database' }),
  rule('up', 'A machine does not answer', 'machines', 'service_up', { condition: 'below', limit: 1, unit: 'plain', hold: 1, severity: 'critical', labels: { team: 'platform' }, summary: '{{machine}} does not answer', board: 'machines' }),
  rule('traffic', 'Fewer visitors than usual', 'shop', 'sum(rate(http_requests_total{service="web"}[5m])) / sum(rate(http_requests_total{service="web"}[5m] offset 7d))', { condition: 'below', limit: 0.4, hold: 15, severity: 'warning', labels: { team: 'shop' }, summary: 'Only {{value}} times as many visitors as a week ago', paused: true }),
];

export const CONTACTS: readonly Contact[] = [
  { id: 'platform', name: 'Platform on duty', ways: [{ kind: 'pager', to: '+31 6 555 0117' }, { kind: 'chat', to: '#platform-duty' }] },
  { id: 'payments', name: 'Payments on duty', ways: [{ kind: 'pager', to: '+31 6 555 0128' }, { kind: 'mail', to: 'payments@rowseven.example' }] },
  { id: 'shop', name: 'Shop team', ways: [{ kind: 'chat', to: '#shop' }, { kind: 'mail', to: 'shop@rowseven.example' }] },
  { id: 'status', name: 'Status page', ways: [{ kind: 'web', to: 'https://status.rowseven.example/hooks/alerts' }] },
];
/** From top to bottom. The last one takes whatever is left. */
export const ROUTES: readonly Route[] = [
  { id: 'r-status', matchers: [{ label: 'severity', op: '=', value: 'critical' }], contact: 'status', goesOn: true, again: 60 },
  { id: 'r-payments', matchers: [{ label: 'team', op: '=', value: 'payments' }], contact: 'payments', goesOn: false, again: 30 },
  { id: 'r-platform', matchers: [{ label: 'team', op: '=', value: 'platform' }, { label: 'severity', op: '!=', value: 'info' }], contact: 'platform', goesOn: false, again: 240 },
  { id: 'r-rest', matchers: [], contact: 'shop', goesOn: false, again: 720 },
];
const at = (ms: number): string => new Date(ms).toISOString();
export const SILENCES: readonly Silence[] = [
  { id: 's-mail', matchers: [{ label: 'service', op: '=', value: 'mail' }], from: at(OPENED - 2 * HOUR), to: at(OPENED + 4 * HOUR), by: 'ilse', why: 'We know: the mail server lets us send slowly until tonight' },
  { id: 's-disk', matchers: [{ label: 'machine', op: '=', value: 'db-2' }, { label: 'severity', op: '=', value: 'warning' }], from: at(OPENED + DAY), to: at(OPENED + DAY + 3 * HOUR), by: 'sanne', why: 'The larger disk goes in' },
  { id: 's-old', matchers: [{ label: 'service', op: '=~', value: 'search|web' }], from: at(OPENED - 2 * DAY - 4 * HOUR), to: at(OPENED - 2 * DAY - 2 * HOUR), by: 'jonas', why: 'Moving to a new version' },
];
