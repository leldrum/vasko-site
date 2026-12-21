import { EnvironmentProviders, Provider } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';

/**
 * Providers minimaux pour monter un composant en test :
 * routeur vide, HttpClient sans réseau (HttpTestingController), services PrimeNG.
 */
export function componentTestProviders(): (Provider | EnvironmentProviders)[] {
  return [
    provideRouter([]),
    provideHttpClient(),
    provideHttpClientTesting(),
    MessageService,
    ConfirmationService,
    providePrimeNG()
  ];
}

/** Construit un faux JWT (signature factice) avec la date d'expiration donnée, en secondes. */
export function fakeJwt(exp: number | undefined, extra: Record<string, unknown> = {}): string {
  const b64url = (o: object) =>
    btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const payload: Record<string, unknown> = { sub: 'test@vasko.fr', ...extra };
  if (exp !== undefined) {
    payload['exp'] = exp;
  }
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(payload)}.signature`;
}

/** Secondes epoch dans `offsetSeconds` secondes. */
export const inSeconds = (offsetSeconds: number) => Math.floor(Date.now() / 1000) + offsetSeconds;
