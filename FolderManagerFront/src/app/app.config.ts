import { ApplicationConfig, importProvidersFrom, APP_INITIALIZER } from '@angular/core';
import { provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';
import { routes } from './app.routes';
import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { authInterceptor } from './interceptors/auth.interceptor';
import { TranslateModule, TranslateLoader, TranslateService } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { ImageViewerComponent } from './components/image-viewer/image-viewer.component';
import { PdfViewerComponent } from './components/pdf-viewer/pdf-viewer.component';
import { MapViewerComponent } from './components/file-preview/map-viewer/map-viewer.component';
import { TextViewerComponent } from './components/text-viewer/text-viewer.component';

// AoT requires an exported function for factories
export function HttpLoaderFactory(http: HttpClient) {
  return new TranslateHttpLoader(http, './assets/i18n/', '.json');
}

// Initialize translate service
export function initializeTranslateFactory(translate: TranslateService) {
  return () => {
    translate.addLangs(['en', 'fr']);
    const savedLang = localStorage.getItem('preferredLanguage');
    translate.setDefaultLang('en');
    translate.use(savedLang || 'en');
  };
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withComponentInputBinding(), withViewTransitions()),
    provideHttpClient(
      withInterceptors([authInterceptor])
    ),
    importProvidersFrom(
      TranslateModule.forRoot({
        defaultLanguage: 'en',
        loader: {
          provide: TranslateLoader,
          useFactory: HttpLoaderFactory,
          deps: [HttpClient]
        }
      })
    ),
    {
      provide: APP_INITIALIZER,
      useFactory: initializeTranslateFactory,
      deps: [TranslateService],
      multi: true
    },
    ImageViewerComponent,
    PdfViewerComponent,
    MapViewerComponent,
    TextViewerComponent,
  ]
};
