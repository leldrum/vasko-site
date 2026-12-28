import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideClientHydration, withNoHttpTransferCache } from '@angular/platform-browser';
import { ConfirmationService, MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeng/themes/aura';
import { definePreset } from '@primeuix/themes';

import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth-interceptor';

registerLocaleData(localeFr);

/** Thème VASKO : jaune (#fffe03) en aplat sur fond noir, angles presque droits. */
const VaskoPreset = definePreset(Aura, {
  primitive: {
    borderRadius: { none: '0', xs: '2px', sm: '2px', md: '3px', lg: '4px', xl: '4px' }
  },
  semantic: {
    primary: {
      50: '#fffff2',
      100: '#fffec2',
      200: '#fffe8a',
      300: '#fffe52',
      400: '#fffe03',
      500: '#e6e503',
      600: '#bfbe02',
      700: '#999802',
      800: '#737201',
      900: '#4d4c01',
      950: '#262600'
    },
    colorScheme: {
      dark: {
        primary: {
          color: '{primary.400}',
          contrastColor: '#000000',
          hoverColor: '{primary.300}',
          activeColor: '{primary.200}'
        },
        highlight: {
          background: 'rgba(255, 254, 3, .16)',
          focusBackground: 'rgba(255, 254, 3, .24)',
          color: 'rgba(255, 255, 255, .87)',
          focusColor: 'rgba(255, 255, 255, .87)'
        },
        surface: {
          0: '#ffffff',
          50: '#fafafa',
          100: '#f4f4f5',
          200: '#e4e4e7',
          300: '#d4d4d8',
          400: '#a8a79d',
          500: '#7d7c73',
          600: '#55544d',
          700: '#3a3934',
          800: '#262622',
          900: '#161614',
          950: '#0b0b0a'
        }
      }
    }
  }
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    // Reprend le HTML pré-rendu au lieu de le redessiner. Sans withEventReplay :
    // il ajoute un script inline (ng-event-dispatch-contract) dans chaque page.
    // Sans cache HTTP : il renverrait la réponse du build au rafraîchissement des stores,
    // et un concert ajouté depuis n'apparaîtrait pas (les stores transmettent déjà leurs données).
    provideClientHydration(withNoHttpTransferCache()),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({
        scrollPositionRestoration: 'top',
        anchorScrolling: 'enabled'
      })
    ),
    { provide: LOCALE_ID, useValue: 'fr-FR' },
    MessageService,
    ConfirmationService,
    providePrimeNG({
      ripple: true,
      translation: {
        firstDayOfWeek: 1,
        dayNames: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
        dayNamesShort: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
        dayNamesMin: ['Di', 'Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa'],
        monthNames: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
                     'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
        monthNamesShort: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun',
                          'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'],
        today: 'Aujourd\'hui',
        clear: 'Effacer',
        dateFormat: 'dd/mm/yy',
        weekHeader: 'Sem',
        accept: 'Oui',
        reject: 'Non',
        choose: 'Choisir',
        upload: 'Envoyer',
        cancel: 'Annuler',
        emptyMessage: 'Aucun résultat',
        emptyFilterMessage: 'Aucun résultat',
        noFileChosenMessage: 'Aucun fichier choisi',
        passwordPrompt: 'Saisissez un mot de passe'
      },
      theme: {
        preset: VaskoPreset,
        options: {
          darkModeSelector: '.app-dark',
          cssLayer: {
            name: 'primeng',
            order: 'theme, base, primeng, components, utilities'
          }
        }
      }
    })
  ]
};
