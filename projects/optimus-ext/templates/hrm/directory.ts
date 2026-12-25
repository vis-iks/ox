import { Injectable, computed, inject, signal } from '@angular/core';
import { Office } from './office';
import { Staff } from './staff';
import { byName, today } from './words';

export type View = 'cards' | 'table' | 'tree' | 'map' | 'week' | 'skills' | 'growth';

/** Who is looked for on the people page, and how they are shown. It stays while you look at somebody. */
@Injectable()
export class Directory {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly view = signal<View>('cards');
  readonly text = signal('');
  readonly teams = signal<readonly string[]>([]);
  readonly sites = signal<readonly string[]>([]);
  /** Those who left as well. */
  readonly former = signal(false);
  readonly any = computed(() => !!this.text().trim() || this.teams().length > 0 || this.sites().length > 0 || this.former());
  readonly shown = computed(() => {
    const words = this.text().toLowerCase().split(/\s+/).filter(Boolean);
    const all = this.former() && this.office.access() === 'hr' ? this.staff.all() : this.staff.all().filter(({ left }) => !left || left >= today());
    return all.filter((own) => {
      if (this.teams().length && !own.parts.some(({ team }) => this.teams().includes(team))) return false;
      if (this.sites().length && !own.days.some((day) => this.sites().includes(own.where[day]))) return false;
      // Skills and languages count as well: "Spanish" finds who can take that call.
      const text = [own.name, own.role, own.email, this.office.team(own.team).name, ...own.speaks, ...Object.keys(own.skills).filter((skill) => own.skills[skill] >= 3)].join(' ').toLowerCase();
      return words.every((word) => text.includes(word));
    }).sort(byName);
  });

  clear(): void {
    this.text.set('');
    this.teams.set([]);
    this.sites.set([]);
    this.former.set(false);
  }
}
