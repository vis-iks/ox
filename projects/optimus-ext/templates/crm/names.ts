import type { ActivityKind, RecordKind, Standing } from './model';

/** What each kind of record and activity is called, and its icon. */
export const RECORDS: Readonly<Record<RecordKind, { readonly name: string; readonly icon: string; readonly page: 'deals' | 'people' | 'companies' }>> = {
  deal: { name: 'Deal', icon: 'pi pi-briefcase', page: 'deals' },
  person: { name: 'Person', icon: 'pi pi-user', page: 'people' },
  company: { name: 'Company', icon: 'pi pi-building', page: 'companies' },
};
export const ACTIVITIES: Readonly<Record<ActivityKind, { readonly name: string; readonly icon: string }>> = {
  note: { name: 'Note', icon: 'pi pi-file-edit' },
  email: { name: 'Email', icon: 'pi pi-envelope' },
  call: { name: 'Call', icon: 'pi pi-phone' },
  meeting: { name: 'Meeting', icon: 'pi pi-users' },
  task: { name: 'Task', icon: 'pi pi-check-circle' },
  event: { name: 'Change', icon: 'pi pi-history' },
};
export const STANDINGS: Readonly<Record<Standing, { readonly name: string; readonly severity: 'info' | 'success' | 'secondary' }>> = {
  lead: { name: 'Lead', severity: 'info' },
  customer: { name: 'Customer', severity: 'success' },
  former: { name: 'Former customer', severity: 'secondary' },
};
export const SOURCES: readonly string[] = ['Website', 'Someone told them', 'Trade fair', 'We called them', 'Existing customer'];
export const INDUSTRIES: readonly string[] = ['Ferries', 'Harbours', 'Shipyards', 'Dredging', 'Fishing', 'Tours'];
export const OUTCOMES: readonly string[] = ['Spoke to them', 'No answer', 'Left a message'];
export const LENGTHS: readonly { readonly value: number; readonly label: string }[] = [{ value: 1800, label: '30 min' }, { value: 3600, label: '1 hour' }, { value: 5400, label: '1.5 hours' }, { value: 7200, label: '2 hours' }];
/** What you can sell, with its price for a year. */
export const PRODUCTS: readonly { readonly id: string; readonly name: string; readonly price: number }[] = [
  { id: 'plan', name: 'Planning, per ship', price: 2400 },
  { id: 'crew', name: 'Crew rosters, per ship', price: 1200 },
  { id: 'berth', name: 'Berths, per quay', price: 3600 },
  { id: 'screens', name: 'Screens on the quay', price: 900 },
  { id: 'start', name: 'Setting up and training', price: 4500 },
];
