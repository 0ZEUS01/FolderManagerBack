import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

// Import PDF.js setup
import './assets/js/pdf-setup';

bootstrapApplication(AppComponent, appConfig)
  .catch(err => console.error(err));
