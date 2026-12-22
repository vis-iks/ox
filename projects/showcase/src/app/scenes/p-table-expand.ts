import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';

@Component({
  selector: 'sc-scene-p-table-expand',
  imports: [Button, TableModule],
  template: `
    <p-table [value]="ships" dataKey="name" [expandedRowKeys]="{ Eider: true }">
      <ng-template #header><tr><th class="toggle"></th><th>Ship</th><th>Passengers</th></tr></ng-template>
      <ng-template #body let-ship let-expanded="expanded">
        <tr>
          <td><p-button [pRowToggler]="ship" [text]="true" [rounded]="true" severity="secondary" [icon]="expanded ? 'pi pi-chevron-down' : 'pi pi-chevron-right'" [ariaLabel]="'Sailings of ' + ship.name" /></td>
          <td>{{ ship.name }}</td>
          <td>{{ ship.passengers }}</td>
        </tr>
      </ng-template>
      <ng-template #expandedrow let-ship><tr><td></td><td colspan="2">Sails at {{ ship.times }}</td></tr></ng-template>
    </p-table>
  `,
  styles: `
    .toggle { width: 3rem; }
  `,
})
export class TableExpandScene {
  readonly ships = [{ name: 'Eider', passengers: 280, times: '09:15, 13:20 and 17:05' }, { name: 'Grutto', passengers: 480, times: '10:05 and 14:45' }, { name: 'Wulp', passengers: 190, times: '11:30' }];
}
