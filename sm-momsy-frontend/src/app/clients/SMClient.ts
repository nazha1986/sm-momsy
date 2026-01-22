import { HttpClient } from '@angular/common/http';

import { Configuration } from './sm/configuration';
import { UserManagementService } from './sm/api/user-management.service';
import { NotificationsService } from './sm/api/notifications.service';
// import { AuditLogsService } from './sm/api/audit-logs.service';
import { AuthenticationService } from './sm/api/authentication.service';
import { EnumerationsService } from './sm/api/enumerations.service';
import { PasswordRecoveryService } from './sm/api/password-recovery.service';
import { CarriersService } from './sm/api/carriers.service';
import { TrackContainerService } from './sm/api/track-container.service';
import { AuditLogsService } from './sm/api/audit-logs.service';


export class SMClient {
  public readonly user: UserManagementService;
  public readonly notifications: NotificationsService;
  public readonly audit: AuditLogsService;
  public readonly auth: AuthenticationService;
  public readonly enums: EnumerationsService;
  public readonly password: PasswordRecoveryService;
  public readonly carrier: CarriersService;
  public readonly trackContainer: TrackContainerService;


  constructor(private httpClient: HttpClient, private basePath: string, private nkApiConfigFactory: Configuration) {
    this.user = new UserManagementService(this.httpClient, this.basePath, this.nkApiConfigFactory);
    this.notifications = new NotificationsService(this.httpClient, this.basePath, this.nkApiConfigFactory);
    this.audit = new AuditLogsService(this.httpClient, this.basePath, this.nkApiConfigFactory);
    this.auth = new AuthenticationService(this.httpClient, this.basePath, this.nkApiConfigFactory);
    this.enums = new EnumerationsService(this.httpClient, this.basePath, this.nkApiConfigFactory);
    this.password = new PasswordRecoveryService(this.httpClient, this.basePath, this.nkApiConfigFactory);
    this.carrier = new CarriersService(this.httpClient, this.basePath, this.nkApiConfigFactory);
    this.trackContainer = new TrackContainerService(this.httpClient, this.basePath, this.nkApiConfigFactory);
  }
}
