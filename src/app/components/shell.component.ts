import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { CrisisDisclaimerComponent } from './crisis-disclaimer.component';
import { InAppNavComponent } from './in-app-nav.component';

interface ShellData {
  wide?: boolean;
  bare?: boolean;
  dark?: boolean;
}

/**
 * Top-level layout for every screen except the landing page. The crisis
 * disclaimer lives here (not per screen) so it persists across navigation.
 */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, InAppNavComponent, CrisisDisclaimerComponent],
  template: `
    <div class="app-shell">
      <app-in-app-nav />
      <main class="app-main">
        <div
          class="app-container"
          [class.app-container--wide]="data().wide"
          [class.app-container--bare]="data().bare"
        >
          <router-outlet />
        </div>
      </main>
      <app-crisis-disclaimer [onDark]="!!data().dark" />
    </div>
  `,
})
export class ShellComponent {
  private readonly router = inject(Router);

  readonly data = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map((): ShellData => {
        let route: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
        while (route?.firstChild) route = route.firstChild;
        return (route?.data ?? {}) as ShellData;
      }),
    ),
    { initialValue: {} as ShellData },
  );
}
