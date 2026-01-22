const fs = require('fs');
const path = require('path');

// const sourceDir = 'C:\\Users\\2220\\eclipseWorkspace\\cmpWorkspace\\sm-momsy\\sm-momsy\\src\\main\\java\\it\\sm\\oms'; // 📂 Cartella da cui prendere i file
const sourceDir = 'C:\\Users\\2220\\eclipseWorkspace\\cmpWorkspace\\sm-momsy-oms\\sm-momsy'; // 📂 Cartella da cui prendere i file

const outputFile = 'C:\\Users\\2220\\Downloads\\merged\\merged_java.txt';

const ignoreFolders = [
       'target',        // build output Maven
    'bin',           // build output Eclipse
    '.settings',     // configurazioni Eclipse
    '.git',
    'test',    
    'gradle',
    'logs',
    // 'audit',
    // 'websocket',
    // 'jwt',
    // 'dto',
    'sources',
    'msc',
    'openapi',
    'build',
    // 'exception',
    'util'

          // se vuoi escludere i test
    // 'resources'      // se vuoi escludere le risorse
]; 

// Percorsi completi da ignorare
const ignoreExactPaths = [path.join('..', 'pages/_auth.scss'),
    path.join('..', 'pages/_error.scss'), 
    // path.join('..', 'build/generated/sources/annotationProcessor'),
    path.join('..', 'build'),

]; 
// const ignoreExactPaths = [path.join('..', '/pages/auth'),path.join('..', '/pages/cloud'),path.join('..', '/pages/error'),path.join('..', '/pages/admin')]; 

const allowedExtensions = [ 
    '.java', 
    // '.yml', 
    // '.gradle', 
     '.sql'
    // '.xml'  // per pom.xml, se serve
]; // Estensioni da includere



const unallowedFiles= [
    'pom.xml',
    'module-info.java',
    'application-test.yml',
    'application-dev.yml',
    'application-prod.yml',

    // CONTROLLER
    // "AuditLogController.java",
    // "AuthController.java",
    "CacheManagementController.java",
    "CarrierController.java",
    "CsrfController.java",
    "EnumerationsController.java",
    "NotificationController.java",
    "PasswordRecoveryController.java",
    "TrackingAlertController.java",
    "TrackingController.java",
    // "UserController.java",

    // SERVICE
    "AdminResetTokenService.java",
    "AlertDetectionService.java",
    "AuthService.java",
    "CarrierIntegrationService.java",
    "EmailService.java",
    "EnumerationsService.java",
    "GeocodingService.java",
    "GeoLocationService.java",
    "NotificationDispatcherService.java",
    "NotificationService.java",
    "PasswordRecoveryService.java",
    "PortDistanceCalculator.java",
    "PortService.java",
    "ProgressCalculationService.java",
    "ProgressUpdateService.java",
    "SmsService.java",
    "TokenService.java",
    "TrackingAlertService.java",
    "TrackingPollingService.java",
    "TrackingService.java",
    "UserService.java",
    "WhatsappService.java",

    // SERVICE IMPL
    // "AuthServiceImpl.java",
    "CarrierIntegrationServiceImpl.java",
    "EmailServiceImpl.java",
    "EnumerationsServiceImpl.java",
    "NotificationServiceImpl.java",
    "PasswordRecoveryServiceImpl.java",
    "PortServiceImpl.java",
    "TokenServiceImpl.java",
    "TrackingAlertServiceImpl.java",
    "TrackingPollingServiceImpl.java",
    "TrackingServiceImpl.java",
    "UserServiceImpl.java",
    "WhatsappServiceImpl.java",
    "ProgressCalculationServiceImpl.java",
    "ProgressUpdateServiceImpl.java",
    "SmsServiceImpl.java",
    "PortDistanceCalculatorImpl.java",
    "GeocodingServiceImpl.java",
    "GeoLocationServiceImpl.java",
    "NotificationDispatcherServiceImpl.java",
    "AlertDetectionServiceImpl.java",
    "ArrivingSoonNotificationServiceImpl.java",

    // SERVICE HELPER
    "TrackingEventProcessor.java",
    "TrackingLocationHelper.java",
    "TrackingStateTransitionHelper.java",

    // CONFIG
    // "ApplicationProperties.java",
    "AsyncConfig.java",
    "CacheConfig.java",
    "CarrierIntegrationProperties.java",
    "CorsConfig.java",
    "CustomPostgreSQLDialect.java",
    // "JpaAuditingConfig.java",
    "MaerskClientConfig.java",
    "MscClientConfig.java",
    "OpenApiConfig.java",
    "RedisConfig.java",
    // "SecurityConfig.java",
    "WebSocketConfiguration.java",

    // DOMAIN ENTITY
    // "AuditLog.java",
    // "BaseEntity.java",
    // "Carrier.java",
    // "GeoLocation.java",
    // "Location.java",
    // "PasswordResetToken.java",
    // "PollingHistory.java",
    // "Port.java",
    // "TrackingAlert.java",
    // "TrackingContainer.java",
    // "TrackingEvent.java",
    // "TrackingLocation.java",
    // "User.java",
    // "UserAlertRead.java",
    // "UserLocation.java",

    // DOMAIN ENTITY ENUMS
    // "AlertSeverity.java",
    // "AlertType.java",
    // "ArrivalUrgency.java",
    // "AuditActionType.java",
    // "EventType.java",
    // "ExceptionState.java",
    // "Language.java",
    // "LifecycleState.java",
    // "Location.java",
    // "NotificationChannel.java",
    // "NotificationTrigger.java",
    // "SystemState.java",
    // "TrackingNumberType.java",
    // "UserRole.java",
    // "UserStatus.java",

    // DOMAIN REPOSITORY
    // "AuditLogRepository.java",
    // "CarrierRepository.java",
    // "GeoLocationRepository.java",
    // "LocationRepository.java",
    // "PasswordResetTokenRepository.java",
    // "PollingHistoryRepository.java",
    // "PortRepository.java",
    // "TrackingAlertRepository.java",
    // "TrackingContainerRepository.java",
    // "TrackingEventRepository.java",
    // "UserAlertReadRepository.java",
    // "UserRepository.java",

    // DOMAIN REPOSITORY CUSTOM
    // "TrackingRepositoryCustom.java",
    // "TrackingRepositoryCustomImpl.java",
    // "UserRepositoryCustom.java",
    // "UserRepositoryCustomImpl.java",

    // DTO MAPPER
    "CarrierMapper.java",
    "GeoLocationMapper.java",
    "LocationMapper.java",
    "PortMapper.java",
    "TrackingAlertMapper.java",
    "TrackingEventMapper.java",
    "TrackingMapper.java",
    "UserMapper.java",

    // DTO REQUEST
    // "AdminResetPasswordRequest.java",
    // "BulkTrackingRequest.java",
    // "CreateTrackingRequest.java",
    // "ForgotPasswordRequest.java",
    // "LoginRequest.java",
    // "PortRequest.java",
    // "ResetPasswordRequest.java",
    // "TrackingFilterRequest.java",
    // "UpdateTrackingRequest.java",
    // "UserCreateRequest.java",
    // "UserFilterRequest.java",
    // "UserUpdateRequest.java",
    // "VerifyOtpRequest.java",

    // DTO RESPONSE
    "AuthResponse.java",
    "CarrierResponse.java",
    "ForgotPasswordResponse.java",
    "GeoLocationResponse.java",
    "LocationResponse.java",
    "NominatimAddress.java",
    "NominatimResponse.java",
    "PageResponse.java",
    "PortResponse.java",
    "ResetPasswordResponse.java",
    "TrackingAlertResponse.java",
    "TrackingDetailResponse.java",
    "TrackingEventResponse.java",
    "TrackingProgressResponse.java",
    "TrackingResponse.java",
    "TrackingStatsResponse.java",
    "UserResponse.java",
    "UserStatsResponse.java",
    "VerifyOtpResponse.java",

    // EXCEPTION
    // "ErrorCode.java",
    // "ErrorResponse.java",
    // "GlobalExceptionHandler.java",

    // EXCEPTION CUSTOM
    "CarrierIntegrationException.java",
    "DuplicateResourceException.java",
    "ResourceNotFoundException.java",
    "UnauthorizedException.java",
    "ValidationException.java",

    // INTEGRATION CARRIER
    "CarrierAdapter.java",
    "CarrierAdapterFactory.java",
    "MaerskCarrierAdapter.java",
    "MscCarrierAdapter.java",

    // INTEGRATION MODEL
    "CarrierApiResponse.java",
    "StandardizedTrackingData.java",

    // SECURITY
    // "CustomUserDetails.java",
    // "SecurityUtils.java",
    // "UserDetailsServiceImpl.java",

    // SECURITY JWT
    "JwtAuthenticationEntryPoint.java",
    "JwtTokenFilter.java",
    "JwtTokenProvider.java",

    // SECURITY PERMISSIONS
    // "CustomPermissionEvaluator.java",
    // "HasPermission.java",
    // "PermissionAspect.java",
    // "PermissionService.java",

    // SECURITY WEBSOCKET
    "WebSocketSecurityInterceptor.java",

    // AUDIT
    // "Auditable.java",
    // "AuditAspect.java",

    // SERVICE MODEL
    "DetectedAlert.java",
    "NotificationRequest.java",

    // UTIL
    "Constants.java",
    // "PortNameUtils.java",
    // "ValidationUtils.java",

    // MAIN
    "NkMomsyOmsApplication.java",

    // TEST
    "NkMomsyOmsApplicationTests.java",

    // GENERATED
    "EventsApi.java",
    "ApiClient.java",
    "ApiKeyAuth.java",
    "Authentication.java",
    "HttpBasicAuth.java",
    "HttpBearerAuth.java",
    "BeanValidationException.java",
    "JavaTimeFormatter.java",
    "RFC3339DateFormat.java",
    "RFC3339InstantDeserializer.java",
    "RFC3339JavaTimeModule.java",
    "ServerConfiguration.java",
    "ServerVariable.java",
    "StringUtil.java",
    "Address.java",
    "BaseEquipmentEvent.java",
    "BaseEvent.java",
    "BaseEventBody.java",
    "BaseShipmentEvent.java",
    "BaseTransportEvent.java",
    "DocumentTypeCode.java",
    "EmptyIndicatorCode.java",
    "EquipmentEvent.java",
    "EquipmentEventTypeCode.java",
    "Error.java",
    "FacilityTypeCodeTRN.java",
    "Get200ResponseInner.java",
    "InlineResponseDefault.java",
    "Location.java",
    "ModeOfTransport.java",
    "OperationsTransportEvent.java",
    "ShipmentEvent.java",
    "ShipmentEventTypeCode.java",
    "SubErrorsInner.java",
    "TransportCall.java",
    "TransportCallAllOfLocation.java",
    "TransportEvent.java",
    "TransportEventTypeCode.java",
    "Vessel.java",
    "ApiError.java",
    "ApiValidationError.java",
    "DocumentReference.java",
    "Event.java",
    "Events.java",
    "Reference.java",
    "Seal.java",
    "Errors.java",
    "EventLocation.java",
    "ReferenceType.java",
    "SealSource.java",
    "CarrierMapperImpl.java",
    "GeoLocationMapperImpl.java",
    "LocationMapperImpl.java",
    "PortMapperImpl.java",
    "TrackingAlertMapperImpl.java",
    "TrackingEventMapperImpl.java",
    "TrackingMapperImpl.java",
    "UserMapperImpl.java",
    "QAuditLog.java",
    "QBaseEntity.java",
    "QCarrier.java",
    "QGeoLocation.java",
    "QLocation.java",
    "QPasswordResetToken.java",
    "QPollingHistory.java",
    "QPort.java",
    "QTrackingAlert.java",
    "QTrackingContainer.java",
    "QTrackingEvent.java",
    "QTrackingLocation.java",
    "QUser.java",
    "QUserAlertRead.java",
    "QUserLocation.java"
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