import { Component } from '@angular/core';
import { OxAvatarStack } from 'optimus-ext/avatar-stack';

/**
 * Basic
 * Who is in a team, a talk or a shared folder. Rest on somebody for their name, and on the last one for the others.
 */
@Component({
  selector: 'ox-demo-avatar-stack-basic',
  imports: [OxAvatarStack],
  template: `<ox-avatar-stack [people]="team" [max]="4" />`,
})
export class AvatarStackBasicDemo {
  readonly team = ['Ada Vermeer', 'Ben Osei', 'Cas Rivera', 'Dewi Putra', 'Eva Lind', 'Finn Maas', 'Gita Rao'].map((name) => ({ name }));
}

/**
 * Sizes
 * The sizes of a person's avatar. Set `--ox-avatar-stack-ground` when it lies on another ground than the page.
 */
@Component({
  selector: 'ox-demo-avatar-stack-sizes',
  imports: [OxAvatarStack],
  template: `
    <ox-avatar-stack [people]="team" [max]="3" size="small" />
    <ox-avatar-stack [people]="team" [max]="3" />
    <ox-avatar-stack [people]="team" [max]="3" size="large" />
    <div><ox-avatar-stack [people]="team" [max]="3" /></div>
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; align-items: center; gap: 1.5rem; }
    div { padding: 0.75rem 1rem; border-radius: var(--p-content-border-radius); background: var(--p-highlight-background); --ox-avatar-stack-ground: var(--p-highlight-background); }
  `,
})
export class AvatarStackSizesDemo {
  readonly team = ['Ada Vermeer', 'Ben Osei', 'Cas Rivera', 'Dewi Putra', 'Eva Lind'].map((name) => ({ name }));
}
