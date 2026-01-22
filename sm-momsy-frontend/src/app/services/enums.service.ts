// src/app/services/enums.service.ts (NUOVO FILE)
import { Injectable } from '@angular/core';
import { BehaviorSubject, firstValueFrom, Observable, takeUntil } from 'rxjs';
import { ClientsService } from '../clients/clients.service';
import {
  EnumResponseUserRole,
  EnumResponseUserStatus,
  EnumResponseLanguage,
  LocationResponse,
  PortResponse,
  EnumResponseAuditActionType,
  EnumResponseAuditCriticality,
  EnumResponseAuditResourceType
} from '../clients/sm';

@Injectable({
  providedIn: 'root'
})
export class EnumsService {
  private rolesSubject = new BehaviorSubject<EnumResponseUserRole[]>([]);
  private statusesSubject = new BehaviorSubject<EnumResponseUserStatus[]>([]);
  private languagesSubject = new BehaviorSubject<EnumResponseLanguage[]>([]);
  private locationsSubject = new BehaviorSubject<LocationResponse[]>([]);
  private portsSubject = new BehaviorSubject<PortResponse[]>([]);

  public roles$ = this.rolesSubject.asObservable();
  public statuses$ = this.statusesSubject.asObservable();
  public languages$ = this.languagesSubject.asObservable();
  public locations$ = this.locationsSubject.asObservable();
  public ports$ = this.portsSubject.asObservable();

  private auditActionTypesSubject = new BehaviorSubject<EnumResponseAuditActionType[]>([]);
  private auditCriticalitiesSubject = new BehaviorSubject<EnumResponseAuditCriticality[]>([]);
  private auditResourceTypesSubject = new BehaviorSubject<EnumResponseAuditResourceType[]>([]);

  public auditActionTypes$ = this.auditActionTypesSubject.asObservable();
  public auditCriticalities$ = this.auditCriticalitiesSubject.asObservable();
  public auditResourceTypes$ = this.auditResourceTypesSubject.asObservable();

  constructor(private clientsService: ClientsService) {
  }

  async loadAll(): Promise<void> {
    try {
      const [
        roles, 
        statuses, 
        languages, 
        locations, 
        ports,
        auditActions,
        auditCriticalities,
        auditResources
      ] = await Promise.all([
        firstValueFrom(this.clientsService.getSMAppClient().enums.getUserRoles()),
        firstValueFrom(this.clientsService.getSMAppClient().enums.getUserStatuses()),
        firstValueFrom(this.clientsService.getSMAppClient().enums.getLanguages()),
        firstValueFrom(this.clientsService.getSMAppClient().enums.getActiveLocations()),
        firstValueFrom(this.clientsService.getSMAppClient().enums.getAllPorts()),
        firstValueFrom(this.clientsService.getSMAppClient().enums.getAuditActionTypes()),
        firstValueFrom(this.clientsService.getSMAppClient().enums.getAuditCriticalities()),
        firstValueFrom(this.clientsService.getSMAppClient().enums.getAuditResourceTypes())
      ]);

      this.rolesSubject.next(roles);
      this.statusesSubject.next(statuses);
      this.languagesSubject.next(languages);
      this.locationsSubject.next(locations);
      this.portsSubject.next(ports);
      this.auditActionTypesSubject.next(auditActions);
      this.auditCriticalitiesSubject.next(auditCriticalities);
      this.auditResourceTypesSubject.next(auditResources);
    } catch (error) {
      console.error('Failed to load enumerations:', error);
    }
  }

  getAuditActionTypes$(): Observable<EnumResponseAuditActionType[]> {
    if (this.auditActionTypesSubject.value.length === 0) {
      this.clientsService.getSMAppClient().enums.getAuditActionTypes()
        .subscribe(types => this.auditActionTypesSubject.next(types));
    }
    return this.auditActionTypes$;
  }

  getAuditCriticalities$(): Observable<EnumResponseAuditCriticality[]> {
    if (this.auditCriticalitiesSubject.value.length === 0) {
      this.clientsService.getSMAppClient().enums.getAuditCriticalities()
        .subscribe(crits => this.auditCriticalitiesSubject.next(crits));
    }
    return this.auditCriticalities$;
  }

  getAuditResourceTypes$(): Observable<EnumResponseAuditResourceType[]> {
    if (this.auditResourceTypesSubject.value.length === 0) {
      this.clientsService.getSMAppClient().enums.getAuditResourceTypes()
        .subscribe(resources => this.auditResourceTypesSubject.next(resources));
    }
    return this.auditResourceTypes$;
  }

  getAuditActionTypes(): EnumResponseAuditActionType[] {
    return this.auditActionTypesSubject.value;
  }

  getAuditCriticalities(): EnumResponseAuditCriticality[] {
    return this.auditCriticalitiesSubject.value;
  }

  getAuditResourceTypes(): EnumResponseAuditResourceType[] {
    return this.auditResourceTypesSubject.value;
  }

   async reloadPorts(): Promise<void> {
    try {
      const [ports] = await Promise.all([
        firstValueFrom(this.clientsService.getSMAppClient().enums.getAllPorts())
      ]);
      this.portsSubject.next(ports);
    } catch (error) {
      console.error('Failed to load enumerations:', error);
    }
  }

  getRoles(): EnumResponseUserRole[] {
    return this.rolesSubject.value;
  }

  getStatuses(): EnumResponseUserStatus[] {
    return this.statusesSubject.value;
  }

  getLanguages(): EnumResponseLanguage[] {
    return this.languagesSubject.value;
  }

  getLocations(): LocationResponse[] {
    return this.locationsSubject.value;
  }

  getPorts(): PortResponse[] {
    return this.portsSubject.value;
  }
}