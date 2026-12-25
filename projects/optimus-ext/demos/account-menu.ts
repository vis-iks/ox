import { Component, signal } from '@angular/core';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OX_ACCOUNT_MENU_IMPORTS } from 'optimus-ext/account-menu';
import { OxPersonAvatar } from 'optimus-ext/person-avatar';

const BOX = 'display: flex; align-items: flex-start; justify-content: flex-end; min-height: 16rem';

/**
 * Basic
 * Who is signed in, and a row per setting with its value at the end. Rows are your own buttons or links; `opens` marks one that opens a dialog.
 */
@Component({
  selector: 'ox-demo-account-menu-basic',
  imports: [OX_ACCOUNT_MENU_IMPORTS],
  template: `
    <div style="${BOX}">
      <ox-account-menu name="Robin de Vries" detail="robin · Editor" [(open)]="open">
        <button type="button" oxAccountMenuItem icon="pi pi-moon" label="Appearance" value="Dark" opens="dialog"></button>
        <button type="button" oxAccountMenuItem icon="pi pi-language" label="Language" [value]="language()" (click)="language.set(language() === 'English' ? 'Nederlands' : 'English')"></button>
        <div oxAccountMenuGroup><button type="button" oxAccountMenuItem icon="pi pi-sign-out" label="Sign out"></button></div>
      </ox-account-menu>
    </div>
  `,
})
export class AccountMenuBasicDemo {
  readonly open = signal(true);
  readonly language = signal('English');
}

/**
 * Your own button and rows
 * `oxAccountMenuButton` draws what is in the button, `oxAccountMenuHead` the menu's head; `oxAccountMenuRow` holds a control and leaves the menu open.
 */
@Component({
  selector: 'ox-demo-account-menu-templates',
  imports: [OxPersonAvatar, ToggleSwitch, OX_ACCOUNT_MENU_IMPORTS],
  template: `
    <div style="${BOX}">
      <ox-account-menu name="Noor Bakker" detail="Planning">
        <ng-template oxAccountMenuButton let-view><ox-person-avatar decorative name="Noor Bakker" />@if (!view.small) {<span>Noor</span>}</ng-template>
        <ng-template oxAccountMenuHead let-view><div class="ox-account-menu-head"><strong>{{ view.name }}</strong><span class="ox-account-menu-detail">{{ view.detail }} · Utrecht</span></div></ng-template>
        <div oxAccountMenuRow><span>Do not disturb</span><p-toggleswitch ariaLabel="Do not disturb" /></div>
        <a oxAccountMenuItem href="#" icon="pi pi-user" label="Profile"></a>
      </ox-account-menu>
    </div>
  `,
})
export class AccountMenuTemplatesDemo {}
