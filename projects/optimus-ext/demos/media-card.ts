import { Component } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { OxMediaCard } from 'optimus-ext/media-card';
import { OxNameColor } from 'optimus-ext/name-color';

/** A drawn picture as an address, so the example needs no file. */
const picture = (hue: number): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="hsl(${hue} 45% 72%)"/><circle cx="240" cy="54" r="20" fill="hsl(${hue + 40} 80% 88%)"/><path d="M0 125Q80 80 160 115T320 100V180H0Z" fill="hsl(${hue} 35% 45%)"/><path d="M0 150Q100 118 190 145T320 135V180H0Z" fill="hsl(${hue} 40% 30%)"/></svg>`)}`;

/**
 * Basic
 * Something live, something you were halfway through, and an album with buttons of its own.
 */
@Component({
  selector: 'ox-demo-media-card-basic',
  imports: [Avatar, Button, OxMediaCard, OxNameColor],
  template: `
    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); gap: 1.5rem 1rem">
      <ox-media-card title="Building a wooden boat, day 12" owner="Ada Vermeer" detail="1.2k watching" badge="Live" live [image]="pictures[0]">
        <p-avatar oxMediaCardAvatar label="A" shape="circle" oxNameColor="Ada Vermeer" />
      </ox-media-card>
      <ox-media-card title="Sourdough for beginners" owner="Bo Janssen" detail="Yesterday" badge="14:32" [progress]="0.4" [image]="pictures[1]">
        <p-avatar oxMediaCardAvatar label="B" shape="circle" oxNameColor="Bo Janssen" />
      </ox-media-card>
      <ox-media-card title="Autumn in the hills" detail="48 photos" [image]="pictures[2]">
        <p-button oxMediaCardActions icon="pi pi-ellipsis-v" severity="secondary" size="small" [text]="true" [rounded]="true" ariaLabel="More for Autumn in the hills" />
      </ox-media-card>
    </div>
  `,
})
export class MediaCardBasicDemo {
  readonly pictures = [200, 30, 100].map(picture);
}
