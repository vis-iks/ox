import type { Account, AccountKind } from './model';

/** The accounts the page books on by itself. */
export const BANK = '1000';
export const CUSTOMERS_OWE = '1300';
export const VAT_OWED = '1500';
export const VAT_DUE = '1510';
export const CLAIM = '1520';
export const SUPPLIERS = '1600';
export const UNSORTED = '2990';

/** Your own chart of accounts goes here. */
export const ACCOUNTS: readonly Account[] = [
  { id: '0100', name: 'Equipment', kind: 'have' },
  { id: BANK, name: 'Bank', kind: 'have' },
  { id: CUSTOMERS_OWE, name: 'Customers', kind: 'have' },
  { id: CLAIM, name: 'VAT to get back', kind: 'have' },
  { id: VAT_OWED, name: 'VAT on sales', kind: 'owe' },
  { id: VAT_DUE, name: 'VAT to pay', kind: 'owe' },
  { id: SUPPLIERS, name: 'Suppliers', kind: 'owe' },
  { id: UNSORTED, name: 'To be sorted out', kind: 'owe' },
  { id: '0500', name: 'Put in', kind: 'own' },
  { id: '0550', name: 'Taken out', kind: 'own' },
  { id: '8000', name: 'Design', kind: 'income' },
  { id: '8010', name: 'Workshops', kind: 'income' },
  { id: '8100', name: 'Costs charged on', kind: 'income' },
  { id: '4000', name: 'Travel', kind: 'cost' },
  { id: '4100', name: 'Office', kind: 'cost' },
  { id: '4200', name: 'Software and phone', kind: 'cost' },
  { id: '4300', name: 'Work by others', kind: 'cost' },
  { id: '4400', name: 'Bank charges', kind: 'cost' },
  { id: '4500', name: 'Food and drinks', kind: 'cost' },
  { id: '4600', name: 'Printing', kind: 'cost' },
];
export const KINDS: readonly { readonly id: AccountKind; readonly name: string }[] = [
  { id: 'have', name: 'What you have' },
  { id: 'owe', name: 'What you owe' },
  { id: 'own', name: 'Yours' },
  { id: 'income', name: 'Income' },
  { id: 'cost', name: 'Costs' },
];
export const RATES = [21, 9, 0].map((rate) => ({ rate, label: `${rate}%` }));

const BY_ID = new Map(ACCOUNTS.map((own) => [own.id, own]));
export const accountOf = (id: string): Account => BY_ID.get(id) ?? { id, name: 'Unknown', kind: 'have' };
export const accountName = (id: string): string => `${id} ${accountOf(id).name}`;
export const named = (kind: AccountKind): readonly { readonly id: string; readonly label: string }[] => ACCOUNTS.filter((own) => own.kind === kind).map(({ id }) => ({ id, label: accountName(id) }));
/** On these a balance is what came in on the left; on the others, on the right. */
export const isLeft = (id: string): boolean => ['have', 'cost'].includes(accountOf(id).kind);
