/** One thing to pick: a label, a person, a status. */
export interface PickerItem {
  readonly id: string;
  readonly label: string;
  /** A quiet second line. */
  readonly detail?: string;
  /** An icon class (`pi pi-user`). */
  readonly icon?: string;
  /** A dot in this colour, any CSS colour. */
  readonly color?: string;
}

/** The ids of what the list holds: many, one, or none (`null`). */
export function idsOf(value: string | readonly string[] | null | undefined): readonly string[] {
  if (value === null || value === undefined) return [];
  return typeof value === 'string' ? [value] : value;
}

/** Whether what was typed can become a new item: something is typed, and nothing has that name yet. */
export function canCreateItem(items: readonly PickerItem[], query: string): boolean {
  const name = query.trim().toLowerCase();
  return name !== '' && !items.some((item) => item.label.toLowerCase() === name);
}
