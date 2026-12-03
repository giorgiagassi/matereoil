import { Component, computed, input } from '@angular/core';

/** Onda periodica (periodo 30): scorrendo di metà larghezza il movimento è continuo. */
export const ONDA = 'M0 6 Q7.5 0 15 6 T30 6 T45 6 T60 6 T75 6 T90 6 T105 6 T120 6 V12 H0Z';

/** Disegno del silo con l'olio che ondeggia e qualche bollicina. */
@Component({
  selector: 'app-tank',
  template: `
    <div
      class="tank"
      [class.tank-low]="perc() < 10"
      role="img"
      [attr.aria-label]="'Pieno al ' + perc() + '%'"
    >
      <div class="tank-fill" [style.height.%]="perc()">
        <svg class="wave wave-back" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true">
          <path [attr.d]="onda" />
        </svg>
        <svg class="wave wave-front" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true">
          <path [attr.d]="onda" />
        </svg>
        @if (perc() > 12) {
          <i class="bubble"></i><i class="bubble"></i><i class="bubble"></i>
        }
      </div>
      <span class="tank-shine" aria-hidden="true"></span>
      <span class="tank-perc">{{ perc() }}%</span>
    </div>
  `,
})
export class Tank {
  readonly giacenza = input.required<number>();
  readonly capienza = input.required<number>();

  protected readonly perc = computed(() => {
    const c = this.capienza();
    if (!c) return 0;
    return Math.max(0, Math.min(100, Math.round((this.giacenza() / c) * 100)));
  });

  protected readonly onda = ONDA;
}
