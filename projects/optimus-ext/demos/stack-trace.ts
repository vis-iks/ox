import { Component } from '@angular/core';
import { OxStackFrame, OxStackTrace } from 'optimus-ext/stack-trace';

const JS = `TypeError: Cannot read properties of undefined (reading 'total')
    at computeTotal (src/checkout/cart.ts:42:17)
    at Array.map (<anonymous>)
    at /app/node_modules/express/lib/router/layer.js:95:5
    at processTicksAndRejections (node:internal/process/task_queues:95:5)`;

const JAVA = `java.lang.IllegalStateException: Reservation expired
\tat com.northstar.stock.Reservations.confirm(Reservations.java:118)
\tat com.northstar.stock.api.StockController.reserve(StockController.java:57)
\tat org.springframework.web.servlet.FrameworkServlet.service(FrameworkServlet.java:897)
Caused by: java.sql.SQLTimeoutException: query timed out
\tat org.postgresql.jdbc.PgStatement.execute(PgStatement.java:420)
\t... 12 more`;

const SOURCES = {
  'src/checkout/cart.ts': ['export function computeTotal(cart: Cart): number {', '  let total = 0;', '  for (const line of cart.lines) {', '    total += line.price * line.quantity;', '  }', '  return total + cart.discount.total;', '}'].join('\n'),
};

/**
 * Basic
 * The message, then the frames: your code stands out and each run of library frames folds into one row. JavaScript, Java and Go traces are read.
 */
@Component({
  selector: 'ox-demo-stack-trace-basic',
  imports: [OxStackTrace],
  template: `<ox-stack-trace [trace]="trace" [appPrefixes]="['src/']" />`,
})
export class StackTraceBasicDemo {
  readonly trace = JS;
}

/**
 * Source and causes
 * With `sources` an app frame opens to the code around its line. A Java trace keeps its "Caused by" lines, and `appPrefixes` says which packages are yours.
 */
@Component({
  selector: 'ox-demo-stack-trace-source',
  imports: [OxStackTrace],
  template: `
    <ox-stack-trace [trace]="js" [appPrefixes]="['src/']" [sources]="sources" [contextLines]="2" />
    <ox-stack-trace [trace]="java" [appPrefixes]="['com.northstar.']" [showLibrary]="true" />
  `,
})
export class StackTraceSourceDemo {
  readonly js = JS;
  readonly java = JAVA;
  readonly sources = SOURCES;
}

/**
 * Template
 * `oxStackFrame` draws a frame's kind, function and location; the row, the fold and the source stay.
 */
@Component({
  selector: 'ox-demo-stack-trace-template',
  imports: [OxStackTrace, OxStackFrame],
  template: `
    <ox-stack-trace [trace]="trace" [appPrefixes]="['src/']">
      <ng-template oxStackFrame let-view>
        <strong>{{ view.name }}</strong>
        <em>{{ view.location }}</em>
      </ng-template>
    </ox-stack-trace>
  `,
})
export class StackTraceTemplateDemo {
  readonly trace = JS;
}
