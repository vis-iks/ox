import { board, panel, queries, query, section, spot } from './make';
import type { Board, Options, Threshold, Variable, Word } from './model';

/** The dashboards of Row Seven. */
const above = (warn: number, bad: number): Pick<Options, 'base' | 'thresholds'> => ({ base: 'good', thresholds: [{ from: warn, tone: 'warn' }, { from: bad, tone: 'bad' }] satisfies Threshold[] });
const HEALTH: readonly Word[] = [{ value: 2, text: 'Works', tone: 'good' }, { value: 1, text: 'Slow', tone: 'warn' }, { value: 0, text: 'Down', tone: 'bad' }];
const UP: readonly Word[] = [{ value: 1, text: 'Up', tone: 'good' }, { value: 0, text: 'Down', tone: 'bad' }];
const variable = (name: string, label: string, metric: string, more: Partial<Variable> = {}): Variable => ({ name, label, kind: 'label', metric, from: name, list: [], many: true, all: true, value: ['*'], ...more });
const requests = (service: string): string => `sum by (service) (rate(http_requests_total{service${service}}[$__interval]))`;
const failing = (service: string): string => `sum by (service) (rate(http_requests_total{service${service}, code=~"5.."}[$__interval])) / ${requests(service)} * 100`;
const slowest = (share: number, service: string, by = 'service, '): string => `histogram_quantile(${share}, sum by (${by}le) (rate(http_request_duration_seconds_bucket{service${service}}[$__interval])))`;
const memory = (machine: string): string => `machine_memory_used_bytes{machine${machine}} / machine_memory_total_bytes{machine${machine}} * 100`;

const SHOP = board('shop', 'The shop now', 'shop', ['overview', 'sale'], [
  section('shop-top', '', [
    panel('sold', 'number', 'Tickets sold', spot(0, 0, 5, 4), queries(['sum(increase(tickets_sold_total{event=~"$event"}[$__interval]))']), { options: { reduce: 'total', compare: '1d', base: 'info' } }),
    panel('revenue', 'number', 'Revenue', spot(5, 0, 5, 4), queries(['sum(increase(revenue_euros_total{event=~"$event"}[$__interval]))']), { options: { unit: 'euro', reduce: 'total', compare: '1d', base: 'info' } }),
    panel('failed', 'number', 'Failed payments', spot(10, 0, 4, 4), queries([failing('="payments"')]), { options: { unit: 'percent', ...above(2, 5) } }),
    panel('waiting', 'number', 'In the waiting room', spot(14, 0, 5, 4), queries(['queue_waiting']), { note: 'People who wait until there is room in the shop. It opens for a big sale.', options: above(2000, 5000) }),
    panel('checkout', 'number', 'Placing an order', spot(19, 0, 5, 4), queries([slowest(0.95, '="orders"')]), { note: 'All but the slowest 5% of the orders are quicker than this.', options: { unit: 'seconds', ...above(1, 3) } }),
    panel('tickets', 'lines', 'Tickets a minute', spot(0, 4, 15, 9), queries(['sum by (event) (rate(tickets_sold_total{event=~"$event"}[$__interval])) * 60', '{{event}}']), { options: { unit: 'perMinute', draw: 'area', stack: true, legend: 'table', legendShows: ['last', 'max'] } }),
    panel('alerts', 'alerts', 'What needs somebody', spot(15, 4, 9, 9), []),
  ]),
  section('shop-up', 'Are we up', [
    panel('health', 'states', 'Services', spot(0, 0, 13, 10), queries(['service_health', '{{service}}']), { options: { words: HEALTH } }),
    panel('per-service', 'table', 'Per service', spot(13, 0, 11, 10), queries([requests('=~".+"'), 'Requests'], [failing('=~".+"'), 'Fail'], [slowest(0.95, '=~".+"'), '95% within']), { options: { unit: 'perSecond', overrides: [{ series: 'Fail', unit: 'percent' }, { series: '95% within', unit: 'seconds' }] } }),
  ]),
  section('shop-pay', 'Can people pay', [
    panel('results', 'lines', 'How payments end', spot(0, 0, 12, 8), queries(['sum by (result) (rate(payments_total[$__interval])) * 60', '{{result}}']), { options: { unit: 'perMinute', draw: 'bars', stack: true, overrides: [{ series: 'paid', hue: 'green' }, { series: 'declined', hue: 'yellow' }, { series: 'failed', hue: 'red' }] } }),
    panel('pay-heat', 'heat', 'How long payments take', spot(12, 0, 12, 8), queries(['sum by (le) (increase(http_request_duration_seconds_bucket{service="payments"}[$__interval]))']), { note: 'Each column is a moment. The darker a box, the more payments took that long.', options: { unit: 'seconds' } }),
    panel('errors', 'lines', 'Requests that fail', spot(0, 8, 12, 8), queries([failing('=~"web|seats|orders|payments"'), '{{service}}']), { options: { unit: 'percent', limits: 'line', thresholds: [{ from: 5, tone: 'bad' }] } }),
    panel('pool', 'lines', 'Connections of db-1', spot(12, 8, 12, 8), queries(['db_connections{machine="db-1"}', 'In use'], ['db_connections_max{machine="db-1"}', 'At most']), { options: { legendShows: ['last', 'max'], overrides: [{ series: 'At most', hue: 'red', dashed: true }] } }),
  ]),
  section('shop-says', 'What the services say', [
    panel('shop-log', 'logs', 'Errors', spot(0, 0, 15, 11), queries(['{level="error"}'])),
    panel('left', 'bars', 'Seats left', spot(15, 0, 9, 6), queries(['seats_left{event=~"$event"}', '{{event}}']), { options: { base: 'bad', thresholds: [{ from: 400, tone: 'warn' }, { from: 1500, tone: 'good' }] } }),
    panel('who', 'text', 'Who to call', spot(15, 6, 9, 5), [], { html: '<p><strong>Paying does not work:</strong> Payments on duty, then the bank at +31 6 555 0142.</p><p><strong>The waiting room is too long:</strong> let in fewer people first, and tell customer service.</p><p>Written down in full in the <a href="https://handbook.rowseven.example/duty">duty handbook</a>.</p>' }),
  ]),
  section('shop-machines', 'Machines', [
    panel('shop-cpu', 'lines', 'Processor', spot(0, 0, 12, 8), queries(['machine_cpu_percent', '{{machine}}']), { options: { unit: 'percent', max: 100 } }),
    panel('shop-disk', 'bars', 'Disks', spot(12, 0, 12, 8), queries(['machine_disk_percent', '{{machine}}']), { options: { unit: 'percent', max: 100, ...above(80, 90) } }),
  ], true),
], { note: 'What everybody looks at first.', variables: [variable('event', 'Event', 'tickets_sold_total')] });

const SALE = board('sale', 'Sale of Night Ferries', 'shop', ['sale'], [
  section('sale-top', '', [
    panel('nf-gauge', 'gauge', 'Sold out for', spot(0, 0, 6, 7), queries(['(40000 - seats_left{event="Night Ferries"}) / 40000 * 100', 'of 40,000 seats']), { options: { unit: 'percent', min: 0, max: 100, base: 'info', thresholds: [{ from: 90, tone: 'good' }] } }),
    panel('nf-rate', 'lines', 'Tickets a minute, and the same time last week', spot(6, 0, 18, 7), queries(['sum(rate(tickets_sold_total[$__interval])) * 60', 'Today'], ['sum(rate(tickets_sold_total[$__interval] offset 7d)) * 60', 'Last week']), { options: { unit: 'perMinute', draw: 'area', legendShows: ['max'], overrides: [{ series: 'Last week', hue: 'gray', draw: 'line', dashed: true }] } }),
  ]),
  section('sale-door', 'The waiting room', [
    panel('nf-wait', 'lines', 'People waiting', spot(0, 0, 12, 8), queries(['queue_waiting', 'Waiting']), { options: { draw: 'area', limits: 'line', thresholds: [{ from: 5000, tone: 'bad' }] } }),
    panel('nf-time', 'lines', 'How long they wait', spot(12, 0, 12, 8), queries(['queue_wait_seconds', 'Wait']), { options: { unit: 'seconds', limits: 'area', base: 'none', thresholds: [{ from: 600, tone: 'warn' }, { from: 1200, tone: 'bad' }] } }),
    panel('nf-held', 'lines', 'Seats in baskets', spot(0, 8, 12, 8), queries(['seats_held', '{{event}}']), { options: { draw: 'area', stack: true } }),
    panel('nf-method', 'lines', 'How people pay', spot(12, 8, 12, 8), queries(['sum by (method) (rate(payments_total{result="paid"}[$__interval])) * 60', '{{method}}']), { options: { unit: 'perMinute', draw: 'bars', stack: true } }),
  ]),
  section('sale-after', 'After paying', [
    panel('nf-mail', 'lines', 'Mails that still have to go out', spot(0, 0, 12, 8), queries(['mails_unsent', 'Mails']), { options: { limits: 'line', thresholds: [{ from: 400, tone: 'warn' }] } }),
    panel('nf-mail-log', 'logs', 'What the mail says', spot(12, 0, 12, 8), queries(['{service="mail", level=~"warn|error"}'])),
  ]),
], { note: 'For the people behind the desk while the sale runs.', refresh: 5 });

const SERVICE = board('service', 'One service', 'services', ['services'], [
  section('service-top', '', [
    panel('s-rate', 'number', 'Requests', spot(0, 0, 6, 4), queries([requests('=~"$service"')]), { options: { unit: 'perSecond', base: 'info', compare: '1d' } }),
    panel('s-errors', 'number', 'Fail', spot(6, 0, 6, 4), queries([failing('=~"$service"')]), { options: { unit: 'percent', ...above(2, 5) } }),
    panel('s-p50', 'number', 'Half are quicker than', spot(12, 0, 6, 4), queries([slowest(0.5, '=~"$service"')]), { options: { unit: 'seconds', ...above(0.5, 2) } }),
    panel('s-p95', 'number', '95% are quicker than', spot(18, 0, 6, 4), queries([slowest(0.95, '=~"$service"')]), { options: { unit: 'seconds', ...above(1, 3) } }),
    panel('s-codes', 'lines', 'Requests of $service by answer', spot(0, 4, 12, 8), queries(['sum by (code) (rate(http_requests_total{service=~"$service"}[$__interval]))', '{{code}}']), { options: { unit: 'perSecond', draw: 'bars', stack: true, overrides: [{ series: '200', hue: 'green' }, { series: '404', hue: 'yellow' }, { series: '500', hue: 'orange' }, { series: '503', hue: 'red' }] } }),
    panel('s-times', 'lines', 'How long $service takes', spot(12, 4, 12, 8), queries([slowest(0.5, '=~"$service"', ''), 'Half'], [slowest(0.95, '=~"$service"', ''), '95%'], [slowest(0.99, '=~"$service"', ''), '99%']), { options: { unit: 'seconds', legend: 'table', legendShows: ['last', 'max'] } }),
    panel('s-heat', 'heat', 'All of them by how long they took', spot(0, 12, 12, 9), queries(['sum by (le) (increase(http_request_duration_seconds_bucket{service=~"$service"}[$__interval]))']), { options: { unit: 'seconds' } }),
    panel('s-log', 'logs', 'What $service says', spot(12, 12, 12, 9), queries(['{service=~"$service", level!="debug"}'])),
  ]),
], { note: 'Pick a service at the top: everything here is about that one.', variables: [variable('service', 'Service', 'http_requests_total', { many: false, all: false, value: ['payments'] })] });

const PAYMENTS = board('payments', 'Payments', 'services', ['payments', 'on duty'], [
  section('pay-top', '', [
    panel('p-method', 'lines', 'Paid, by method', spot(0, 0, 14, 8), queries(['sum by (method) (rate(payments_total{result="paid", method=~"$method"}[$__interval])) * 60', '{{method}}']), { options: { unit: 'perMinute', draw: 'area', stack: true, legend: 'table', legendShows: ['last', 'mean', 'max'] } }),
    panel('p-share', 'bars', 'Part that is declined', spot(14, 0, 10, 8), queries(['sum by (method) (increase(payments_total{result="declined", method=~"$method"}[$__range])) / sum by (method) (increase(payments_total{method=~"$method"}[$__range])) * 100', '{{method}}']), { options: { unit: 'percent', max: 10, ...above(4, 8) } }),
  ]),
  section('pay-each', 'One by one', [
    panel('p-each', 'lines', '$method', spot(0, 0, 12, 6), queries(['sum by (result) (rate(payments_total{method=~"$method"}[$__interval])) * 60', '{{result}}']), { repeat: 'method', options: { unit: 'perMinute', overrides: [{ series: 'paid', hue: 'green' }, { series: 'declined', hue: 'yellow' }, { series: 'failed', hue: 'red' }] } }),
  ]),
  section('pay-behind', 'Behind it', [
    panel('p-pool', 'lines', 'Connections to db-1', spot(0, 0, 12, 8), queries(['db_connections{machine="db-1"}', 'In use']), { options: { limits: 'line', max: 220, thresholds: [{ from: 160, tone: 'warn' }, { from: 200, tone: 'bad' }] } }),
    panel('p-log', 'logs', 'Warnings and errors', spot(12, 0, 12, 8), queries(['{service="payments", level=~"warn|error"}'])),
  ]),
], { variables: [variable('method', 'Method', 'payments_total')] });

const SEARCH = board('search', 'Search', 'services', ['services'], [
  section('search-top', '', [
    panel('se-rate', 'lines', 'Searches', spot(0, 0, 12, 8), queries([requests('="search"'), 'Searches'], ['sum by (service) (rate(http_requests_total{service="search"}[$__interval] offset 7d))', 'Last week']), { options: { unit: 'perSecond', overrides: [{ series: 'Last week', hue: 'gray', dashed: true }] } }),
    panel('se-slow', 'lines', 'How long they take', spot(12, 0, 12, 8), queries([slowest(0.95, '="search"'), '95%']), { options: { unit: 'seconds', limits: 'line', thresholds: [{ from: 1, tone: 'warn' }] } }),
    panel('se-db', 'lines', 'Slow questions to db-2', spot(0, 8, 12, 7), queries(['rate(db_slow_queries_total{machine="db-2"}[$__interval]) * 60', 'A minute']), { options: { unit: 'perMinute', draw: 'bars' } }),
    panel('se-cache', 'gauge', 'Found in the cache', spot(12, 8, 12, 7), queries(['sum(rate(cache_reads_total{result="hit"}[$__interval])) / sum(rate(cache_reads_total[$__interval])) * 100', 'of all reads']), { options: { unit: 'percent', min: 0, max: 100, base: 'bad', thresholds: [{ from: 70, tone: 'warn' }, { from: 85, tone: 'good' }] } }),
  ]),
], { from: 'now-7d', refresh: 60 });

const MACHINE = board('machines', 'Machines', 'machines', ['machines'], [
  section('m-all', '', [
    panel('m-up', 'states', 'Up or down', spot(0, 0, 12, 10), queries(['service_up{machine=~"$machine"}', '{{machine}}']), { options: { words: UP } }),
    panel('m-table', 'table', 'All of them', spot(12, 0, 12, 10), queries(['machine_cpu_percent{machine=~"$machine"}', 'Processor'], [memory('=~"$machine"'), 'Memory'], ['machine_disk_percent{machine=~"$machine"}', 'Disk']), { options: { unit: 'percent', ...above(75, 90) } }),
  ]),
  section('m-each', 'One by one', [
    panel('m-cpu', 'lines', '$machine', spot(0, 0, 8, 7), queries(['machine_cpu_percent{machine=~"$machine"}', 'Processor'], [memory('=~"$machine"'), 'Memory']), { repeat: 'machine', options: { unit: 'percent', min: 0, max: 100, legendShows: ['last'] } }),
  ]),
  section('m-net', 'Network', [
    panel('m-in', 'lines', 'In', spot(0, 0, 12, 8), queries(['rate(machine_network_bytes_total{machine=~"$machine", direction="in"}[$__interval])', '{{machine}}']), { options: { unit: 'bytesRate', draw: 'area', stack: true } }),
    panel('m-out', 'lines', 'Out', spot(12, 0, 12, 8), queries(['rate(machine_network_bytes_total{machine=~"$machine", direction="out"}[$__interval])', '{{machine}}']), { options: { unit: 'bytesRate', draw: 'area', stack: true } }),
  ], true),
], { variables: [variable('machine', 'Machine', 'machine_cpu_percent', { value: ['api-1', 'api-2', 'api-3', 'api-4', 'db-1', 'db-2'] })] });

const DATABASE = board('database', 'Databases', 'machines', ['machines', 'on duty'], [
  section('d-top', '', [
    panel('d-disk', 'gauge', 'Disks', spot(0, 0, 8, 7), queries(['machine_disk_percent{machine=~"db-.*"}', '{{machine}}']), { options: { unit: 'percent', min: 0, max: 100, ...above(80, 90) } }),
    panel('d-connections', 'lines', 'Connections', spot(8, 0, 16, 7), queries(['db_connections', '{{machine}}']), { options: { limits: 'line', thresholds: [{ from: 200, tone: 'bad' }] } }),
    panel('d-queries', 'lines', 'Questions', spot(0, 7, 12, 8), queries(['sum by (machine, kind) (rate(db_queries_total[$__interval]))', '{{machine}} {{kind}}']), { options: { unit: 'perSecond' } }),
    panel('d-slow', 'lines', 'Slow questions', spot(12, 7, 12, 8), queries(['rate(db_slow_queries_total[$__interval]) * 60', '{{machine}}']), { options: { unit: 'perMinute', draw: 'bars' } }),
    panel('d-behind', 'lines', 'How far db-2 is behind', spot(0, 15, 12, 7), queries(['db_replica_behind_seconds', 'Behind']), { options: { unit: 'seconds', limits: 'area', thresholds: [{ from: 5, tone: 'warn' }] } }),
    panel('d-fills', 'lines', 'The disk of db-2 fills up', spot(12, 15, 12, 7), queries(['machine_disk_percent{machine="db-2"}', 'Now'], ['machine_disk_percent{machine="db-2"} offset 1d', 'A day ago']), { options: { unit: 'percent', overrides: [{ series: 'A day ago', hue: 'gray', dashed: true }] } }),
  ]),
], { from: 'now-24h' });

const DUTY = board('duty', 'On the wall', 'duty', ['on duty', 'overview'], [
  section('w-top', '', [
    panel('w-alerts', 'alerts', 'Alerts', spot(0, 0, 9, 10), []),
    panel('w-health', 'states', 'Services', spot(9, 0, 15, 10), queries(['service_health', '{{service}}']), { options: { words: HEALTH } }),
    panel('w-sold', 'number', 'Tickets a minute', spot(0, 10, 6, 5), queries(['sum(rate(tickets_sold_total[$__interval])) * 60']), { options: { base: 'info' } }),
    panel('w-fail', 'number', 'Failed payments', spot(6, 10, 6, 5), queries([failing('="payments"')]), { options: { unit: 'percent', ...above(2, 5) } }),
    panel('w-wait', 'number', 'Waiting', spot(12, 10, 6, 5), queries(['queue_waiting']), { options: above(2000, 5000) }),
    panel('w-web', 'number', 'Pages, 95% within', spot(18, 10, 6, 5), queries([slowest(0.95, '="web"')]), { options: { unit: 'seconds', ...above(0.8, 2) } }),
  ]),
], { note: 'Made for the screen beside the coffee machine.', from: 'now-3h' });

export const BOARDS: readonly Board[] = [SHOP, SALE, SERVICE, PAYMENTS, SEARCH, MACHINE, DATABASE, DUTY];

/** What a new dashboard begins with. */
export const FIRST_PANEL = panel('first', 'lines', 'New panel', spot(0, 0, 12, 8), [query('sum by (service) (rate(http_requests_total[$__interval]))', '{{service}}')], { options: { unit: 'perSecond' } });
