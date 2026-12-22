import { Component } from '@angular/core';
import { TableModule } from '@openng/optimus-ui/table';

@Component({
  selector: 'sc-scene-p-table-filter',
  imports: [TableModule],
  template: `
    <p-table [value]="crew" dataKey="name">
      <ng-template #header>
        <tr><th>Name</th><th>Role</th></tr>
        <tr>
          <th><p-columnfilter type="text" field="name" placeholder="Name" [showMenu]="false" ariaLabel="Filter by name" /></th>
          <th><p-columnfilter type="text" field="role" placeholder="Role" [showMenu]="false" ariaLabel="Filter by role" /></th>
        </tr>
      </ng-template>
      <ng-template #body let-person><tr><td>{{ person.name }}</td><td>{{ person.role }}</td></tr></ng-template>
    </p-table>
  `,
})
export class TableFilterScene {
  readonly crew = [{ name: 'Ines Carvalho', role: 'Captain' }, { name: 'Noor Bakker', role: 'Deck' }, { name: 'Tom de Vries', role: 'First mate' }];
}
