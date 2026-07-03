import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/services/theme.service';

/**
 * Root shell. Renders the active route via <router-outlet />.
 * ThemeService is injected here so the saved light/dark theme is applied
 * app-wide from the very first render.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  // Eagerly instantiate the theme service so its effect applies the theme.
  private readonly theme = inject(ThemeService);
}
