import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'https://hiring-dev.internal.kloudspot.com/api/auth/login';
  private tokenKey = 'kloudspot_token';

  constructor(
    private http: HttpClient,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  login(credentials: { username: string, password: string }): Observable<any> {
    const headers = { 'Content-Type': 'application/json' };
    // The user input is likely an email. The API implementation might expect "email" key or "username" key.
    // Given the previous failure, let's try mapping 'username' input to 'email' key if it looks like an email.

    let payload: any = { password: credentials.password };
    if (credentials.username.includes('@')) {
      payload['email'] = credentials.username;
      // Some APIs might still expect 'username' even if it is an email, so we can send both or just switch based on content.
      // Let's safe bet: send both or try to send 'username' as the email if the API documentation (not provided) suggests typical patterns.
      // However, standard specific-fix:
      // payload['username'] = credentials.username;
    } else {
      payload['username'] = credentials.username;
    }

    // UPDATE: The user said "correct email and password". 
    // It is highly probable the API expects { "email": "..." ... }.
    // So let's force mapping the input 'username' (from UI) to 'email' (in API payload) if it has '@'.

    return this.http.post<any>(this.apiUrl, payload, { headers }).pipe(
      tap(response => {
        if (response && response.token) {
          this.setToken(response.token);
        }
      })
    );
  }

  setToken(token: string) {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(this.tokenKey, token);
    }
  }

  getToken(): string | null {
    if (isPlatformBrowser(this.platformId)) {
      return localStorage.getItem(this.tokenKey);
    }
    return null;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  logout() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(this.tokenKey);
    }
    this.router.navigate(['/login']);
  }
}
