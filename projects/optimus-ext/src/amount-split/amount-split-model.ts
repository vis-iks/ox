/** How an amount is divided: the same for everybody who is in, by a number of shares each, or exact amounts. */
export type SplitWay = 'even' | 'shares' | 'amounts';

/** Who takes which part: with `even` any number above zero is in, with `shares` it is how many, with `amounts` it is the amount itself. */
export interface AmountSplit {
  readonly way: SplitWay;
  readonly parts: Readonly<Record<string, number>>;
}

/** Somebody, or something, that takes a part. */
export interface SplitParty {
  readonly id: string;
  readonly name: string;
}

/** A payment that settles something: `from` pays `to`. */
export interface Settlement {
  readonly from: string;
  readonly to: string;
  readonly amount: number;
}

const unitOf = (decimals: number): number => 10 ** decimals;

/**
 * What everybody takes, to the cent: the parts always add up to the amount. A cent that is left over goes to
 * those who were rounded down the most, the first of them when it is a tie. With `amounts` it is what was filled in.
 */
export function splitAmount(amount: number, split: AmountSplit, decimals = 2): Readonly<Record<string, number>> {
  const unit = unitOf(decimals);
  const parts = Object.entries(split.parts).filter(([, part]) => part > 0);
  if (split.way === 'amounts') return Object.fromEntries(parts.map(([id, part]) => [id, Math.round(part * unit) / unit]));
  const weights = parts.map(([id, part]) => ({ id, weight: split.way === 'even' ? 1 : part }));
  const total = weights.reduce((sum, { weight }) => sum + weight, 0);
  if (!total) return {};
  const all = Math.round(Math.abs(amount) * unit);
  const cut = weights.map(({ id, weight }, index) => ({ id, index, whole: Math.floor((all * weight) / total), rest: ((all * weight) / total) % 1 }));
  let left = all - cut.reduce((sum, { whole }) => sum + whole, 0);
  const extra = new Set<string>();
  for (const { id } of [...cut].sort((a, b) => b.rest - a.rest || a.index - b.index)) if (left-- > 0) extra.add(id);
  return Object.fromEntries(cut.map(({ id, whole }) => [id, (Math.sign(amount) * (whole + (extra.has(id) ? 1 : 0))) / unit]));
}

/** What is not divided yet; below zero it is too much. Only `amounts` can be off, and a split without anybody in it. */
export function splitLeft(amount: number, split: AmountSplit, decimals = 2): number {
  const unit = unitOf(decimals);
  const given = Object.values(splitAmount(amount, split, decimals)).reduce((sum, part) => sum + Math.round(part * unit), 0);
  return (Math.round(amount * unit) - given) / unit;
}

/** The same split in another way: the amounts of now stay as they are, and who is in stays in. */
export function splitAs(way: SplitWay, amount: number, split: AmountSplit, decimals = 2): AmountSplit {
  if (way === split.way) return split;
  if (way === 'amounts') return { way, parts: splitAmount(amount, split, decimals) };
  return { way, parts: Object.fromEntries(Object.entries(split.parts).map(([id, part]) => [id, part > 0 ? 1 : 0])) };
}

/**
 * Who pays whom, from what everybody is owed (above zero) or owes (below zero): the largest debt goes to who is
 * owed the most, so it takes at most one payment less than there are people.
 */
export function settleUp(balances: Readonly<Record<string, number>>, decimals = 2): readonly Settlement[] {
  const unit = unitOf(decimals);
  const open = Object.entries(balances).map(([id, balance]) => ({ id, cents: Math.round(balance * unit) }));
  const found: Settlement[] = [];
  for (;;) {
    open.sort((a, b) => a.cents - b.cents || a.id.localeCompare(b.id));
    const [debtor, creditor] = [open[0], open.at(-1)];
    if (!debtor || !creditor || debtor.cents >= 0 || creditor.cents <= 0) return found;
    const cents = Math.min(-debtor.cents, creditor.cents);
    found.push({ from: debtor.id, to: creditor.id, amount: cents / unit });
    debtor.cents += cents;
    creditor.cents -= cents;
  }
}
