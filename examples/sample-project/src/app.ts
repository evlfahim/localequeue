import { t } from './i18n';

export function greet(name: string) {
  return t('greeting', { name });
}

export function farewell() {
  return t('farewell');
}

export function welcome(app: string) {
  return t('welcome', { app });
}

export function settings() {
  return t('settings.title');
}

export function notFound(resource: string) {
  return t('errors.notFound', { resource });
}
