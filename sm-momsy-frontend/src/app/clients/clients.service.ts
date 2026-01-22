// src/app/clients/clients.service.ts - AGGIORNATO
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { SMClient } from './SMClient';
import { 
  Configuration as SMConfiguration, 
  ConfigurationParameters as SMConfigurationParameters 
} from './sm';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ClientsService {
  private readonly sm: SMClient;

  constructor(private httpClient: HttpClient) {
    this.sm = new SMClient(
      this.httpClient,
      environment.beServerPrefix,
      nkApiConfigFactory(environment.beServerPrefix)
    );
  }

  getSMAppClient() {
    return this.sm;
  }
}

export function nkApiConfigFactory(baseUrl?: string): SMConfiguration {
  const params: SMConfigurationParameters = {
    basePath: baseUrl,
    // Non gestire il token qui, lo fa l'interceptor
  };
  
  const config = new SMConfiguration(params);
  
  // IMPORTANTE: Sovrascrivi i metodi per forzare application/json
  const originalSelectHeaderAccept = config.selectHeaderAccept.bind(config);
  config.selectHeaderAccept = (accepts: string[]): string | undefined => {
    // Forza sempre application/json se presente
    if (accepts.includes('application/json')) {
      return 'application/json';
    }
    if (accepts.includes('*/*')) {
      return 'application/json';
    }
    return originalSelectHeaderAccept(accepts);
  };
  
  const originalSelectHeaderContentType = config.selectHeaderContentType.bind(config);
  config.selectHeaderContentType = (contentTypes: string[]): string | undefined => {
    // Forza sempre application/json se presente
    if (contentTypes.includes('application/json')) {
      return 'application/json';
    }
    return originalSelectHeaderContentType(contentTypes);
  };
  
  return config;
}