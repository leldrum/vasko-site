import { Component, input } from '@angular/core';

/** Valeur légale, ou repère « à compléter » bien visible si elle n'est pas encore connue. */
@Component({
  selector: 'app-legal-value',
  template: `@if (value()) {{{ value() }}} @else {<mark>à compléter</mark>}`,
  styles: `mark { background: var(--vasko-yellow); color: #000; padding: 0 .35rem; border-radius: .2rem; }`
})
export class LegalValue {
  readonly value = input.required<string | null>();
}
