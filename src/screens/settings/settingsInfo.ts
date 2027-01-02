export const APP_NAME = 'Zyliad AI';
export const APP_VERSION = '1.0.0';
export const APP_VERSION_LABEL = `v${APP_VERSION}`;

export function settingsInfoLabels(text: (french: string, english: string) => string) {
  return {
    title: text('Informations', 'Info'),
    terms: text("Conditions générales d'utilisation", 'Terms of Use'),
    privacy: text('Politique de confidentialité', 'Privacy Policy'),
    report: text("Signaler un problème lié à l'application", 'Report an App Problem'),
    copy: text('Copier', 'Copy'),
    cancel: text('Annuler', 'Cancel'),
    version: text(`Version ${APP_VERSION}`, `Version ${APP_VERSION}`),
  };
}
