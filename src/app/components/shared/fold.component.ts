import { Component, input, model } from '@angular/core';
import { IconComponent } from './icon.component';

/** A row that folds open. Wrap the content in @if (open) so it only loads when needed. */
@Component({
  selector: 'app-fold',
  standalone: true,
  imports: [IconComponent],
  template: `
    <button
      type="button"
      (click)="open.set(!open())"
      [attr.aria-expanded]="open()"
      class="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-paper-50 focus:outline-none focus-visible:bg-cobalt-50 transition-colors"
    >
      <span class="text-sm sm:text-base font-semibold text-ink-900">{{ heading() }}</span>
      <app-icon
        name="chevronDown"
        svgClass="w-4 h-4"
        class="text-ink-500 shrink-0 transition-transform"
        [class.rotate-180]="open()"
      />
    </button>
    @if (open()) {
      <div class="border-t border-paper-200 animate-rise">
        <ng-content />
      </div>
    }
  `
})
export class FoldComponent {
  readonly heading = input.required<string>();
  readonly open = model(false);
}
