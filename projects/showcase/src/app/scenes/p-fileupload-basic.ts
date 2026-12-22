import { Component } from '@angular/core';
import { FileUpload } from '@openng/optimus-ui/fileupload';

@Component({
  selector: 'sc-scene-p-fileupload-basic',
  imports: [FileUpload],
  template: `
    <p-fileupload mode="basic" chooseLabel="Choose a picture" accept="image/*" [customUpload]="true" />
  `,
})
export class FileuploadBasicScene {}
