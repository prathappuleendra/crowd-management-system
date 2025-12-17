import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {
  private baseUrl = 'https://hiring-dev.internal.kloudspot.com/api/analytics';

  // State for selected site
  public siteSubject = new BehaviorSubject<string>('');
  public site$ = this.siteSubject.asObservable();

  constructor(private http: HttpClient, private authService: AuthService) { }

  setSiteId(siteId: string) {
    this.siteSubject.next(siteId);
  }

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    let headers = new HttpHeaders();
    if (token) {
      // Assuming Bearer token
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  getDwellTime(filter: any = {}): Observable<any> {
    return this.http.post(`${this.baseUrl}/dwell`, filter, { headers: this.getHeaders() });
  }

  getFootfall(filter: any = {}): Observable<any> {
    return this.http.post(`${this.baseUrl}/footfall`, filter, { headers: this.getHeaders() });
  }

  getOccupancy(filter: any = {}): Observable<any> {
    return this.http.post(`${this.baseUrl}/occupancy`, filter, { headers: this.getHeaders() });
  }

  getDemographics(filter: any = {}): Observable<any> {
    return this.http.post(`${this.baseUrl}/demographics`, filter, { headers: this.getHeaders() });
  }

  getEntryExit(filter: any = {}): Observable<any> {
    return this.http.post(`${this.baseUrl}/entry-exit`, filter, { headers: this.getHeaders() });
  }
}
