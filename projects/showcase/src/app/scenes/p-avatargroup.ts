import { Component } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { AvatarGroup } from '@openng/optimus-ui/avatargroup';

@Component({
  selector: 'sc-scene-p-avatargroup',
  imports: [Avatar, AvatarGroup],
  template: `
    <p-avatar-group>
      <p-avatar label="I" size="large" shape="circle" />
      <p-avatar label="T" size="large" shape="circle" />
      <p-avatar label="N" size="large" shape="circle" />
      <p-avatar label="+4" size="large" shape="circle" />
    </p-avatar-group>
  `,
})
export class AvatargroupScene {}
