import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

// Import PDF.js setup
import './assets/js/pdf-setup';

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
