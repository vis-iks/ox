import { Component } from '@angular/core';
import { TableModule } from '@openng/optimus-ui/table';

@Component({
  selector: 'sc-scene-p-table-group',
  imports: [TableModule],
  template: `
    <p-table [value]="sailings" rowGroupMode="subheader" groupRowsBy="to" sortField="to" [sortOrder]="1">
      <ng-template #header><tr><th>Time</th><th>Ship</th></tr></ng-template>
      <ng-template #groupheader let-sailing><tr pRowGroupHeader><td colspan="2"><strong>{{ sailing.to }}</strong></td></tr></ng-template>
      <ng-template #body let-sailing><tr><td>{{ sailing.time }}</td><td>{{ sailing.ship }}</td></tr></ng-template>
    </p-table>
  `,
})
export class TableGroupScene {
  readonly sailings = [
    { to: 'Ameland', time: '10:05', ship: 'Grutto' },
    { to: 'Ameland', time: '14:45', ship: 'Grutto' },
    { to: 'Vlieland', time: '09:15', ship: 'Eider' },
    { to: 'Vlieland', time: '11:30', ship: 'Wulp' },
  ];
}
