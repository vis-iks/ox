import { Component, signal } from '@angular/core';
import { GalleriaModule } from '@openng/optimus-ui/galleria';
import { OxStoryPaging, STORY_PAGING_PT } from 'optimus-ext/story-paging';

/**
 * Basic
 * A tap on the right half of the gallery goes to the next item, on the left half back; the bars on top show where you are, and the arrow keys do the same.
 */
@Component({
  selector: 'ox-demo-story-paging-basic',
  imports: [GalleriaModule, OxStoryPaging],
  template: `
    <p-galleria oxStoryPaging [pt]="pt" [value]="slides" [(activeIndex)]="index" [containerStyle]="{ width: '20rem' }">
      <ng-template #item let-slide>
        <div style="height: 12rem; display: grid; place-items: center">{{ slide }}</div>
      </ng-template>
    </p-galleria>
  `,
})
export class StoryPagingBasicDemo {
  readonly pt = STORY_PAGING_PT;
  readonly slides = ['Welcome', 'Pick a plan', 'Invite your team', 'Done'];
  readonly index = signal(0);
}

/**
 * Without keys
 * `oxStoryPagingKeyboard` off leaves the arrow keys alone, for a page where they mean something else.
 */
@Component({
  selector: 'ox-demo-story-paging-keyboard',
  imports: [GalleriaModule, OxStoryPaging],
  template: `
    <p-galleria oxStoryPaging [pt]="pt" [value]="slides" [oxStoryPagingKeyboard]="false" [containerStyle]="{ width: '20rem' }">
      <ng-template #item let-slide>
        <div style="height: 12rem; display: grid; place-items: center">{{ slide }}</div>
      </ng-template>
    </p-galleria>
  `,
})
export class StoryPagingKeyboardDemo {
  readonly pt = STORY_PAGING_PT;
  readonly slides = ['Swipe left', 'Swipe right'];
}
