import { Component } from '@angular/core';
import { OxStatusMatrix, type StatusMatrixCell, type StatusMatrixLegend, statusCellKey } from 'optimus-ext/status-matrix';

@Component({
  selector: 'sc-scene-status-matrix',
  imports: [OxStatusMatrix],
  template: `<ox-status-matrix [rows]="ships" [columns]="checks" [cells]="cells" [legend]="legend" corner="Ship" ariaLabel="Checks before sailing" />`,
})
export class StatusMatrixScene {
  readonly ships = [
    { id: 'eider', label: 'Eider', hint: 'Vlieland' },
    { id: 'scholekster', label: 'Scholekster', hint: 'Terschelling' },
    { id: 'grutto', label: 'Grutto', hint: 'Ameland' },
  ];
  readonly checks = [
    { id: 'engine', label: 'Engine' },
    { id: 'doors', label: 'Bow doors' },
    { id: 'rafts', label: 'Life rafts' },
    { id: 'radio', label: 'Radio' },
  ];
  readonly legend: readonly StatusMatrixLegend[] = [
    { id: 'ok', label: 'Passed', severity: 'success' },
    { id: 'busy', label: 'Under way', severity: 'info' },
    { id: 'due', label: 'Due soon', severity: 'warn' },
    { id: 'failed', label: 'Failed', severity: 'danger' },
  ];
  readonly cells = new Map<string, StatusMatrixCell>([
    [statusCellKey('eider', 'engine'), { status: 'ok', text: '06:40' }],
    [statusCellKey('eider', 'doors'), { status: 'ok', text: '06:52' }],
    [statusCellKey('eider', 'rafts'), { status: 'due', text: '3 days' }],
    [statusCellKey('eider', 'radio'), { status: 'ok', text: '06:55' }],
    [statusCellKey('scholekster', 'engine'), { status: 'ok', text: '07:10' }],
    [statusCellKey('scholekster', 'doors'), { status: 'busy', text: 'Now' }],
    [statusCellKey('scholekster', 'rafts'), { status: 'ok', text: '07:18' }],
    [statusCellKey('grutto', 'engine'), { status: 'failed', text: 'Oil' }],
    [statusCellKey('grutto', 'doors'), { status: 'ok', text: '06:30' }],
    [statusCellKey('grutto', 'rafts'), { status: 'ok', text: '06:41' }],
    [statusCellKey('grutto', 'radio'), { status: 'ok', text: '06:44' }],
  ]);
}
