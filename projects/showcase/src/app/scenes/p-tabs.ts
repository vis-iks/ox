import { Component } from '@angular/core';
import { TabsModule } from '@openng/optimus-ui/tabs';

@Component({
  selector: 'sc-scene-p-tabs',
  imports: [TabsModule],
  template: `
    <p-tabs value="out">
      <p-tablist><p-tab value="out">Outbound</p-tab><p-tab value="back">Return</p-tab><p-tab value="pay">Payment</p-tab></p-tablist>
      <p-tabpanels>
        <p-tabpanel value="out">Friday 16 October, 09:15 from Harlingen.</p-tabpanel>
        <p-tabpanel value="back">Sunday 18 October, 17:05 from Vlieland.</p-tabpanel>
        <p-tabpanel value="pay">Paid by card.</p-tabpanel>
      </p-tabpanels>
    </p-tabs>
  `,
})
export class TabsScene {}
