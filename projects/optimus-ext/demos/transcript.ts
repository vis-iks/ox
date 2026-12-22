import { Component, signal } from '@angular/core';
import { OxTranscript, type TranscriptChapter, type TranscriptCue } from 'optimus-ext/transcript';

const CUES: readonly TranscriptCue[] = [
  { start: 0, text: 'Welcome to the talk.' },
  { start: 6, text: 'First, what we are building.' },
  { start: 14, text: 'It is a small tool for planning shifts.' },
  { start: 25, text: 'Now the data model.' },
  { start: 33, text: 'A shift has a person, a place and a time.' },
];

/**
 * Basic
 * Timed lines; the one being spoken at `time` is marked and kept in view, and a click emits `onSeek` with its start in seconds.
 */
@Component({
  selector: 'ox-demo-transcript-basic',
  imports: [OxTranscript],
  template: `<ox-transcript [cues]="cues" [time]="time()" (onSeek)="time.set($event)" style="height: 10rem" />`,
})
export class TranscriptBasicDemo {
  readonly cues = CUES;
  readonly time = signal(15);
}

/**
 * Chapters
 * Headings group the lines; a click on a heading seeks to its start, and `follow` off stops the list from scrolling along.
 */
@Component({
  selector: 'ox-demo-transcript-chapters',
  imports: [OxTranscript],
  template: `<ox-transcript [cues]="cues" [chapters]="chapters" [time]="time()" [follow]="false" (onSeek)="time.set($event)" style="height: 12rem" />`,
})
export class TranscriptChaptersDemo {
  readonly cues = CUES;
  readonly chapters: readonly TranscriptChapter[] = [
    { start: 0, title: 'Introduction' },
    { start: 25, title: 'Data model' },
  ];
  readonly time = signal(28);
}
