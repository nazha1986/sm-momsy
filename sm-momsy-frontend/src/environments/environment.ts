
export const environment = {
  production: false,
  ambiente: 'local',
  baseHref: "/",
  beServerPrefix: 'http://localhost:8080',
  apiVersion: 'v1',
  cacheUserBrowserDuration: 5, //5 minuti
  cacheLayoutBrowserDuration: 30 * 24 * 60, //30 Giorni
  cacheBrowserDuration: 1 * 12 * 60, //1/2 Giorno,
  socketUrl: 'http://localhost:8080/notifications-ws',
};