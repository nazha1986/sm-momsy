const fs = require('fs');
const path = require('path');

const sourceDir = '../'; // 📂 Cartella da cui prendere i file
const outputFile = 'C:\\Users\\2220\\Downloads\\merged\\merged_code.txt'; // 📄 File di output

// Cartelle da ignorare
const all_folders = [
    // --- Cartelle di Root ---
    'cert',             // Contiene i certificati SSL (es. per l'esecuzione in HTTPS locale).
    'public',           // File statici che vengono copiati così come sono nella build (es. favicon).
    'scripts',          // Script di utilità per l'automazione di task (come quello che hai fornito)         
    
    
    
];
const ignoreFolders = [
    'node_modules', 'dist', '.git', '.angular', '.vscode', 'scripts', 'environments',
    // --- Cartelle Struttura SCSS in 'assets' ---
    // 'abstracts',        // Codice SCSS che non produce output CSS diretto (variabili, mixin, funzioni).
    // 'base',             // Stili di base per elementi HTML (reset, tipografia, animazioni).
    // 'components',       // Stili per componenti specifici riutilizzabili (bottoni, card, modali).
    // 'layout',           // Stili per il layout principale della pagina (griglia, header, footer).
    // 'pages',            // Stili specifici per singole pagine o sezioni.

]; 

// Percorsi completi da ignorare
const ignoreExactPaths = [path.join('..', 'pages/_auth.scss'),
    path.join('..', 'pages/_error.scss'), 
    // path.join('..', '/src/app/components'),

    // path.join('..', '/src/assets/scss/components'),
    // path.join('..', '/src/assets/scss/components'),
    // path.join('..', '/src/assets/scss/abstracts'),
    // path.join('..', '/src/app/components/shared'),
    // path.join('..', '/src/app/components/examples'),
    // path.join('..', '/src/app/clients/'),
    // path.join('..', '/src/app/components/pages/bills/'),
    // path.join('..', '/src/app/components/pages/clients/'),
    // path.join('..', '/src/app/components/pages/error/'),
    // path.join('..', '/src/app/components/pages/orders/'),
    // path.join('..', '/src/app/components/pages/profile/'),
    // path.join('..', '/src/app/components/recover-password'),
    // path.join('..', '/src/app/components/reset-password'),
    // path.join('..', '/src/app/components/pages/products'),

    // path.join('..', '/src/app/components/'),

]; 
// const ignoreExactPaths = [path.join('..', '/pages/auth'),path.join('..', '/pages/cloud'),path.join('..', '/pages/error'),path.join('..', '/pages/admin')]; 

const allowedExtensions = [ 
    '.scss', 
    '.html', 
    '.ts', // '.json', '.js'
]; // Estensioni da includere

const unallowedFiles= [
  // --- File di Configurazione Principale e Root del Progetto ---
  "angular.json",
  "manifest.json",
  "ngsw-config.json",
  "ngsw-worker.js",
  "openapitools.json",
  "package-lock.json",
  "package.json",
  "README.md",
  "tsconfig.app.json",
  "tsconfig.json",
  "tsconfig.spec.json",

  // --- Cartella 'cert' (Certificati) ---
  "cert.pem",
  "key.pem",

  // --- Cartella 'public' (Asset Pubblici) ---
  "favicon.ico",

  // --- Cartella 'scripts' (Script Node.js) ---
  "merge-files-java.js",
  "merge-files.js",
  "print-tree-java.js",
  "print-tree.js",

  // --- Cartella 'src' (Codice Sorgente dell'Applicazione) ---

  // File principali in 'src'
  "environment.ts",
  "index.html",
  "main.ts",
  "styles.scss",

  // File 'swagger-specs' (Definizioni API)
  "sm-openapi.json",
  "licenseInfo.mustache",

  // --- Cartella 'src/app' (Logica dell'Applicazione Angular) ---

  // File principali in 'src/app'
  "app.component.html",
  "app.component.scss",
  "app.component.ts",
  "app.config.ts",
//   "app.routes.ts",
//   "SMClient.ts",

  // --- 'src/app/clients/sm/api' (Servizi API Generati) ---
//   "clients.service.ts",
  "api.ts",
  "audit-logs.service.ts",
  "audit-logs.serviceInterface.ts",
  "authentication.service.ts",
  "authentication.serviceInterface.ts",
  "carriers.service.ts",
  "carriers.serviceInterface.ts",
  "enumerations.service.ts",
  "enumerations.serviceInterface.ts",
  "notifications.service.ts",
  "notifications.serviceInterface.ts",
  "password-recovery.service.ts",
  "password-recovery.serviceInterface.ts",
  "track-container.service.ts",
  "track-container.serviceInterface.ts",
  "tracking-alerts.service.ts",
  "tracking-alerts.serviceInterface.ts",
  "user-management.service.ts",
  "user-management.serviceInterface.ts",
  "api.base.service.ts",
  "api.module.ts",
  "configuration.ts",
  "encoder.ts",
  "index.ts",
  "param.ts",
  "provide-api.ts",
  "variables.ts",
  "README.md",

  // 'src/app/clients/sm/model' (Modelli Dati API Generati)
  "action-breakdown.ts",
  "admin-reset-password-request.ts",
  "audit-log-response.ts",
  "audit-stats-response.ts",
  "auth-response.ts",
  "bulk-tracking-request.ts",
  "carrier-response.ts",
  "create-tracking-request.ts",
  "criticality-breakdown.ts",
  "enum-response-alert-severity.ts",
  "enum-response-alert-type.ts",
  "enum-response-audit-action-type.ts",
  "enum-response-audit-criticality.ts",
  "enum-response-audit-resource-type.ts",
  "enum-response-event-type.ts",
  "enum-response-exception-state.ts",
  "enum-response-language.ts",
  "enum-response-lifecycle-state.ts",
  "enum-response-system-state.ts",
  "enum-response-tracking-number-type.ts",
  "enum-response-user-role.ts",
  "enum-response-user-status.ts",
  "error-response.ts",
  "forgot-password-request.ts",
  "forgot-password-response.ts",
  "geo-location-response.ts",
  "local-time.ts",
  "location-response.ts",
  "location.ts",
  "login-request.ts",
  "models.ts",
  "page-audit-log-response.ts",
  "page-audit-log.ts",
  "page-response.ts",
  "page-tracking-alert-response.ts",
  "pageable-object.ts",
  "port-request.ts",
  "port-response.ts",
  "progress-breakdown.ts",
  "recent-action.ts",
  "reset-password-request.ts",
  "reset-password-response.ts",
  "resource-activity.ts",
  "role-breakdown.ts",
  "sort-object.ts",
  "standardized-event.ts",
  "standardized-tracking-data.ts",
  "tracking-alert-response.ts",
  "tracking-detail-response.ts",
  "tracking-event-response.ts",
  "tracking-progress-response.ts",
  "tracking-response.ts",
  "tracking-stats-response.ts",
  "tracking-summary.ts",
  "update-tracking-request.ts",
  "user-activity.ts",
  "user-create-request.ts",
//   "user-location.ts",
//   "user-response.ts",
  "user-stats-response.ts",
  "user-update-request.ts",
//   "user.ts",
  "validation-error.ts",
  "verify-otp-request.ts",
  "verify-otp-response.ts",

  // --- 'src/app/components' (Componenti dell'UI) ---

  // Componenti Layout/Struttura
//   "main-layout.component.html",
//   "main-layout.component.scss",
//   "main-layout.component.ts",
//   "sidebar.component.html",
  "sidebar.component.scss",
//   "sidebar.component.ts",
  "mobile-bottom-nav.component.html",
  "mobile-bottom-nav.component.scss",
  "mobile-bottom-nav.component.ts",
  "mobile-fab.component.html",
  "mobile-fab.component.scss",
  "mobile-fab.component.ts",
  "pwa-prompt.component.ts",

  // Componenti Pagine Principali
  "dashboard.component.html",
  "dashboard.component.scss",
  "dashboard.component.ts",
  "login.component.html",
  "login.component.scss",
  "login.component.ts",
  "recover-password.component.html",
  "recover-password.component.scss",
  "recover-password.component.ts",
  "reset-password.component.html",
  "reset-password.component.scss",
  "reset-password.component.ts",
  "ui-elements.component.html",
  "ui-elements.component.scss",
  "ui-elements.component.ts",

  // Componenti Pagine Specifiche (sotto 'pages')
//   "audit.component.html",
//   "audit.component.scss",
//   "audit.component.ts",
  "bills.component.html",
  "bills.component.scss",
  "bills.component.spec.ts",
  "bills.component.ts",
  "clients.component.html",
  "clients.component.scss",
  "clients.component.spec.ts",
  "clients.component.ts",
  "error-403.component.ts",
  "error-404.component.ts",
  "error-500.component.ts",
  "error-503.components.ts",
  "orders.component.html",
  "orders.component.scss",
  "orders.component.spec.ts",
  "orders.component.ts",
  "products.component.html",
  "products.component.scss",
  "products.component.spec.ts",
  "products.component.ts",
  "profile.component.html",
  "profile.component.scss",
  "profile.component.ts",
//   "users.component.html",
//   "users.component.scss",
//   "users.component.ts",

  // Componenti di Tracking (sotto 'track-container')
  "alert-detail-bottom-sheet.component.html",
  "alert-detail-bottom-sheet.component.scss",
  "alert-detail-bottom-sheet.component.ts",
  "alerts-arriving-panel.component.html",
  "alerts-arriving-panel.component.scss",
  "alerts-arriving-panel.component.ts",
  "maritime-route.component.html",
  "maritime-route.component.scss",
  "maritime-route.component.ts",
  "timeline-tracking.comonent.ts",
  "timeline-tracking.component.html",
  "track-container.component.html",
  "track-container.component.scss",
  "track-container.component.ts",

  // Componenti Esempio (sotto 'examples')
  "app-generic-examples.component.ts",
  "dropdown-example.component.ts",
  "flatpickr-example.component.ts",
  "modal-example.component.ts",
  "pagination-example.component.ts",
  "progress-example.component.ts",

  // --- 'src/app/components/shared' (Componenti Riutilizzabili/Modali) ---

  // Componenti Base
  "index.ts",
  "accordion.component.ts",
  "alert.component.ts",
  "badge.component.ts",
  "status-badge.component.ts",
  "tag.component.ts",
  "datepicker.component.ts",
  "work-date-picker.component.ts",
  "drawer.component.scss",
  "drawer.component.ts",
  "error-page.component.html",
  "error-page.component.scss",
  "error-page.component.ts",
  "skeleton.component.ts",
  "spinner.component.ts",
  "popover.component.ts",
  "toast.component.ts",
  "tooltip.component.ts",
  "tab-group.component.ts",
  "tab-pane.component.ts",
  "tabs.component.ts",

  // Dropdown e Select
  "dropdown-item.component.ts",
  "dropdown.component.html",
  "dropdown.component.scss",
  "dropdown.component.ts",
  "select-creatable.component.ts",
  "select-dropdown.component.scss",
  "select-dropdown.component.ts",

  // Modali e Notifiche
  "bottom-sheet.component.html",
  "bottom-sheet.component.scss",
  "bottom-sheet.component.ts",
  "modal.component.scss",
  "modal.component.ts",
  "notification-panel.component.html",
  "notification-panel.component.scss",
  "notification-panel.component.ts",

  // Paginazione
  "load-more.component.scss",
  "load-more.component.ts",
  "pagination-info.component.scss",
  "pagination-info.component.ts",
  "pagination.component.scss",
  "pagination.component.ts",
  "simple-pager.component.scss",
  "simple-pager.component.ts",

  // Progress Bar e Indicatori
  "progress-circular.component.scss",
  "progress-circular.component.ts",
  "progress-infinite.component.scss",
  "progress-infinite.component.ts",
  "progress-steps.component.scss",
  "progress-steps.component.ts",
  "progress.component.scss",
  "progress.component.ts",

  // Direttive di UI (sotto 'directives')
  "click-outside.directive.ts",
  "ripple.directive.ts",
  "trigger.directive.ts",

  // Servizi di UI (sotto 'services')
  // (La cartella 'services' qui è vuota, quindi non ci sono file da listare)

  // --- 'src/app/directives' (Direttive Principali) ---
//   "has-permission.directive.ts",
//   "has-role-and-permission.directive.ts",
  "has-role.directive.ts",
  "no-weekend.directive.ts",
  "tooltip.direcive.ts",

  // --- 'src/app/guards' (Guardie di Routing) ---
//   "auth.guard.ts",
  "guest.guard.ts",

  // --- 'src/app/interceptors' (Interceptor HTTP) ---
//   "auth.interceptor.ts",
  "error.interceptor.ts",

  // --- 'src/app/models' (Modelli Dati Locali) ---
  "tracking.model.ts",
//   "user.model.ts",

  // --- 'src/app/pipe' (Pipe per la Formattazione) ---
//   "has-permission.pipe.ts",
//   "has-role.pipe.ts",
  "italian-date.pipe.ts",

  // --- 'src/app/services' (Servizi Logica di Business) ---
  "alert.service.ts",
  "auth.service.ts",
//   "enums.service.ts",
  "flatpickr.service.ts",
  "mobile-experience.service.ts",
  "modal.service.ts",
  "notification.service.ts",
  "password-recovery.service.ts",
  "progress.service.ts",
  "pwa.service.ts",
  "sidebar.service.ts",
  "storage.service.ts",
  "toast.service.ts",
  "tracking.service.ts",
//   "users.service.ts",

  // --- 'src/app/utils' (Utilità e Validatori) ---
  "date-utils.ts",
  "date-validator.ts",
  "email-validator.ts",
  "password-validators.ts",
  "timeline-utils.ts",
  "utils.ts",

  // --- 'src/assets' (Risorse Statiche) ---

  // Cartella 'i18n' (Probabilmente file di traduzione)
  // (La cartella è presente ma vuota nell'output)


  // Cartella 'scss' (Fogli di Stile SCSS)
  "main.scss",

  // SCSS Abstracts
  "_functions.scss",
  "_index.scss",
//   "_mixins.scss",
  "_placeholders.scss",
//   "_variables.scss",

  // SCSS Base
//   "_animations.scss",
  "_reset.scss",
  "_typography.scss",

  // SCSS Components
  "_alerts.scss",
//   "_badges.scss",
//   "_buttons.scss",
  "_cards.scss",
  "_dropdowns.scss",
  "_flatpickr.scss",
  "_forms.scss",
  "_loaders.scss",
  "_modals.scss",
  "_notifications.scss",
  "_pagination.scss",
  "_progress.scss",
//   "_tables.scss",
  "_tabs.scss",
  "_timeline.scss",
  "_tooltips.scss",
//   "_utilities.scss",

  // SCSS Layout e Pagine
  "_grid.scss",
  "_common.scss",
  "_error.scss",

  // SCSS Themes
  "_default.scss"
]

/**
 * Funzione che applica una minificazione leggera al testo finale
 */
function lightMinify(text) {
    // Rimuovi linee vuote multiple (ma lascia una newline)
    let result = text.replace(/\n\s*\n\s*\n+/g, '\n\n');
    
    // Riduci spazi multipli a uno solo (ma preserva i separatori tra file)
    result = result.replace(/([^\/\*])\s{2,}([^\/\*])/g, '$1 $2');
    
    // Rimuovi spazi/tab all'inizio e alla fine delle righe non vuote
    result = result.split('\n').map(line => {
        // Non modificare le righe dei separatori di file
        if (line.includes('/* --- File:')) {
            return line;
        }
        return line.trim();
    }).join('\n');
    
    return result;
}

function mergeFiles(dir, collectedFiles = []) {
    // Verifica percorsi da ignorare
    if (ignoreExactPaths.some(ignorePath => path.resolve(dir) === path.resolve(ignorePath))) {
        return collectedFiles;
    }
    
    // Verifica cartelle da ignorare
    const dirName = path.basename(dir);
    if (ignoreFolders.includes(dirName)) {
        return collectedFiles;
    }

    const items = fs.readdirSync(dir);
    items.forEach(item => {
        const fullPath = path.join(dir, item);
        const stat = fs.lstatSync(fullPath);

        if (stat.isDirectory()) {
            mergeFiles(fullPath, collectedFiles); // 🔁 Se è una cartella, entra dentro
        } else if (allowedExtensions.includes(path.extname(item)) &&
            !unallowedFiles.includes(item)
        ) {
            collectedFiles.push(fullPath); // 📂 Aggiungi il file se l'estensione è permessa
        }
    });

    return collectedFiles;
}

// 🔄 Recupera i file e uniscili
const allFiles = mergeFiles(sourceDir);
let mergedContent = '';

// Stampa i nomi dei file inclusi prima di iniziare il merge
console.log('\n\n--- 📄 File Inclusi nel Merge: ---');
allFiles.forEach(file => {
    console.log(file);
});
console.log('----------------------------------\n');

allFiles.forEach(file => {
    mergedContent += `\n\n/* --- File: ${file} --- */\n\n`; // 📌 Aggiunge separatore tra i file
    mergedContent += fs.readFileSync(file, 'utf8'); // 📖 Legge il contenuto del file
});

// Applica la minificazione al file unito completo
const minifiedContent = lightMinify(mergedContent);

// Scrivi il risultato minificato
fs.writeFileSync(outputFile, minifiedContent, 'utf8');

console.log(`✅ Unione completata! Tutti i file sono stati salvati in: ${outputFile}`);
console.log(`   File processati: ${allFiles.length}`);