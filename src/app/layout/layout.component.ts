import { Component, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../services/auth.service';
import { AnalyticsService } from '../services/analytics.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.css']
})
export class LayoutComponent implements OnInit {
  sites: any[] = [];

  constructor(private authService: AuthService, private http: HttpClient, private analyticsService: AnalyticsService) { }

  ngOnInit() {
    this.fetchSites();
  }

  fetchSites() {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    const url = 'https://hiring-dev.internal.kloudspot.com/api/sites';

    this.http.get<any>(url, { headers }).subscribe({
      next: (res) => {
        // Simple extraction based on standard patterns
        this.sites = res.records || res;

        // Auto-select Avenue Mall or first site to sync state if found
        const defaultSite = Array.isArray(this.sites) ? this.sites.find((s: any) => s.name === 'Avenue Mall') : null;
        if (defaultSite) {
          this.analyticsService.setSiteId(defaultSite.siteId || defaultSite.id);
        }
      },
      error: (err) => {
        console.error('Failed to load sites', err);
      }
    });
  }

  logout() {
    this.authService.logout();
  }

  onSiteChange(target: any) {
    const siteId = target.value;
    console.log('Site changed:', siteId);
    this.analyticsService.setSiteId(siteId);
  }
}
