import { Component } from '@angular/core';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';

@Component({
  selector: 'sc-scene-p-table',
  imports: [TableModule, Tag],
  template: `
    <p-table [value]="sailings" [paginator]="true" [rows]="4" sortField="time" [sortOrder]="1">
      <ng-template #header>
        <tr>
          <th pSortableColumn="time">Time <p-sortIcon field="time" /></th>
          <th pSortableColumn="to">To <p-sortIcon field="to" /></th>
          <th pSortableColumn="ship">Ship <p-sortIcon field="ship" /></th>
          <th>Status</th>
        </tr>
      </ng-template>
      <ng-template #body let-sailing>
        <tr>
          <td>{{ sailing.time }}</td>
          <td>{{ sailing.to }}</td>
          <td>{{ sailing.ship }}</td>
          <td><p-tag [value]="sailing.status" [severity]="sailing.status === 'On time' ? 'success' : 'warn'" /></td>
        </tr>
      </ng-template>
    </p-table>
  `,
})
export class TableScene {
  readonly sailings = [
    { time: '09:15', to: 'Vlieland', ship: 'Eider', status: 'On time' },
    { time: '09:40', to: 'Terschelling', ship: 'Scholekster', status: 'Delayed' },
    { time: '10:05', to: 'Ameland', ship: 'Grutto', status: 'On time' },
    { time: '11:30', to: 'Vlieland', ship: 'Wulp', status: 'On time' },
    { time: '13:20', to: 'Terschelling', ship: 'Eider', status: 'On time' },
    { time: '14:45', to: 'Ameland', ship: 'Grutto', status: 'Delayed' },
  ];
}
