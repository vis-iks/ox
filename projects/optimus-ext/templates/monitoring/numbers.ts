import { Injectable, inject } from '@angular/core';
import { answer } from './answers';
import { parseLog } from './language';
import { Mistake } from './lexer';
import { countLines, linesOf } from './lines';
import type { Answer, Line, LogLevel, Query, Span, Trouble } from './model';
import { type Values, momentsOf } from './reckon';
import { Sources } from './sources';

export interface LogAnswer {
  readonly lines: readonly Line[];
  readonly times: readonly number[];
  readonly counts: Readonly<Record<LogLevel, readonly number[]>> | null;
  readonly trouble: Trouble | null;
}
const NONE: Answer = { times: [], series: [], troubles: [] };

/** Asks the sources. Here the answers are worked out on the spot; with a real source this is where the request goes out. */
@Injectable()
export class Numbers {
  private readonly sources = inject(Sources);
  /** The last answers: several panels often ask the same. */
  private readonly known = new Map<string, Answer>();

  ask(queries: readonly Query[], span: Span, values: Values, source = 'metrics'): Answer {
    const trouble = this.sources.trouble(source);
    if (trouble) return { ...NONE, troubles: [{ query: '', text: trouble, from: 0, to: 0 }] };
    // The moments lie on round times, so within one step there is nothing new to work out.
    const key = JSON.stringify([queries.filter(({ hidden }) => !hidden), Math.ceil(span.from / span.step), Math.floor(span.to / span.step), span.step, values]);
    let own = this.known.get(key);
    if (!own) {
      own = answer(queries, span, values);
      if (this.known.size > 120) this.known.clear();
      this.known.set(key, own);
    }
    return own;
  }
  /** Lines of the log, and with `counted` how many there were over time. */
  lines(text: string, span: Span, values: Values, source = 'logs', { most = 300, counted = false } = {}): LogAnswer {
    const none = { lines: [], times: [], counts: null };
    const trouble = this.sources.trouble(source);
    if (trouble) return { ...none, trouble: { text: trouble, from: 0, to: 0 } };
    try {
      const query = parseLog(text);
      const times = counted ? momentsOf(span) : [];
      return { lines: linesOf(query, span.from, span.to, most, values), times, counts: counted ? countLines(query, times, span.step, values) : null, trouble: null };
    } catch (error) {
      if (!(error instanceof Mistake)) throw error;
      return { ...none, trouble: error.trouble };
    }
  }
}
