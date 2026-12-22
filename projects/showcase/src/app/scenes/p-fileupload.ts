import { Component } from '@angular/core';
import { FileUpload } from '@openng/optimus-ui/fileupload';

@Component({
  selector: 'sc-scene-p-fileupload',
  imports: [FileUpload],
  template: `
    <p-fileupload [multiple]="true" accept="image/*" [maxFileSize]="1000000" [customUpload]="true">
      <ng-template #empty>Drag pictures here.</ng-template>
    </p-fileupload>
  `,
})
export class FileuploadScene {}
