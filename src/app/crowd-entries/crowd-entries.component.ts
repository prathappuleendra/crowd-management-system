import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AnalyticsService } from '../services/analytics.service';
import { WebsocketService } from '../services/websocket.service';

@Component({
  selector: 'app-crowd-entries',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './crowd-entries.component.html',
  styleUrls: ['./crowd-entries.component.css']
})
export class CrowdEntriesComponent implements OnInit {
  records: any[] = [];
  isLoading = false;
  currentPage = 1;
  pageSize = 10;
  totalPages = 0; // Added totalPages tracking

  currentSiteId: string = '';

  constructor(
    private analyticsService: AnalyticsService,
    private wsService: WebsocketService
  ) { }

  ngOnInit() {
    this.analyticsService.site$.subscribe(siteId => {
      this.currentSiteId = siteId;
      console.log('CrowdEntries: Site changed to', siteId);
      this.currentPage = 1;
      this.fetchEntries(this.currentPage);
    });

    this.wsService.listen<any>('entry').subscribe(data => this.handleRealtimeUpdate(data));
    this.wsService.listen<any>('exit').subscribe(data => this.handleRealtimeUpdate(data));
    this.wsService.listen<any>('crowd-update').subscribe(data => this.handleRealtimeUpdate(data));
  }

  get pages(): (number | string)[] {
    const total = this.totalPages || 5;
    const current = this.currentPage;

    // Use a Set to collect relevant pages to display
    const p = new Set<number>();
    p.add(1);
    if (total > 1) p.add(total);

    // Always show current and neighbors (+/- 2)
    for (let i = current - 2; i <= current + 2; i++) {
      if (i > 1 && i < total) p.add(i);
    }

    // Sort numbers
    const sorted = Array.from(p).sort((a, b) => a - b);
    const output: (number | string)[] = [];

    // Build output with dots only if gap > 1
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0) {
        const prev = sorted[i - 1];
        const curr = sorted[i];
        const gap = curr - prev;

        if (gap === 2) {
          // If gap is exactly 2 (e.g. 1 -> 3), just show 2
          output.push(prev + 1);
        } else if (gap > 2) {
          // If gap is substantial, show dots
          output.push('...');
        }
      }
      output.push(sorted[i]);
    }

    return output;
  }

  handleRealtimeUpdate(data: any) {
    console.log('Realtime Update:', data);
    if (this.currentPage === 1 && data) {
      this.records = [data, ...this.records];
    }
  }

  fetchEntries(page: number) {
    this.isLoading = true;
    this.currentPage = page;

    const now = Date.now();
    let payload: any;

    if (this.currentSiteId) {
      payload = {
        siteId: this.currentSiteId,
        fromUtc: now - (365 * 24 * 60 * 60 * 1000), // Last 365 Days
        toUtc: now,
        pageNumber: this.currentPage, // Attempt 1-based index if 0 yielded nothing, but mainly the time is the issue.
        pageSize: this.pageSize
      };
    } else {
      // Fallback: Default to Last 30 Days instead of All Time (Epoch) to improve performance.
      const days30 = 30 * 24 * 60 * 60 * 1000;
      const startOfTime = now - days30;

      payload = {
        page: this.currentPage,
        limit: this.pageSize,
        startTime: startOfTime,
        endTime: now,
        start_time: startOfTime,
        end_time: now
      };
    }

    this.analyticsService.getEntryExit(payload).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        console.log('API Response:', res);

        let totalRecords = 0;

        if (res && res.records) {
          this.records = res.records;
          // Try to find total
          totalRecords = res.total || res.totalCount || res.totalRecords || 0;
        } else if (Array.isArray(res)) {
          this.records = res;
          totalRecords = res.length; // If array, assume total is length? Or unknown?
        } else {
          this.records = [];
        }

        // Mock data fallback if empty (Requested by user to ensure UI is filled)
        if (this.records.length === 0) {
          console.warn('API returned 0 records, using mock data.');
          this.records = this.generateMockRecords();
          totalRecords = 50; // Pretend we have more
        }

        // Update total pages logic
        if (totalRecords > 0) {
          this.totalPages = Math.ceil(totalRecords / this.pageSize);
        } else {
          // Infinite/Unknown length strategy:
          if (this.records.length === this.pageSize) {
            // Have full page of data, assume next page exists.
            // Also ensure we don't shrink the view below 5 pages initially
            this.totalPages = Math.max(this.totalPages, this.currentPage + 1, 5);
          } else {
            // End of list reached (partial page or empty)
            // If we are past 5, clamp to current. If < 5, keep at least what we showed if possible, or just clamp.
            // Actually if records < pageSize, this IS the last page.
            this.totalPages = Math.max(this.currentPage, 1);
          }
        }

      },
      error: (err) => {
        this.isLoading = false;
        console.error('API failed', err);
        this.records = [];
      }
    });
  }

  onPageChange(page: number) {
    // If user clicks '...', it passes null/string context. We handle number only.
    if (!page || page < 1 || (this.totalPages > 0 && page > this.totalPages)) return;
    this.fetchEntries(page);
  }

  generateMockRecords(): any[] {
    const names = ['Tammy Wehner', 'Lowell Pacocha', 'Bradley Ernser', 'Abel Raynor', 'Winifred Ondricka', 'Raquel Gottlieb DDS', 'Wendell Bergstrom DDS', 'Rex Bode', 'Julie Kris', 'Tony Dickens'];
    const genders = ['female', 'male', 'female', 'female', 'male', 'male', 'male', 'male', 'male', 'male'];
    const mockData = [];

    const now = Date.now();
    for (let i = 0; i < 10; i++) {
      const entryTime = now - Math.floor(Math.random() * 10000000);
      const dwell = Math.floor(Math.random() * 60);
      mockData.push({
        personName: names[i] || `Visitor ${i}`,
        gender: genders[i] || 'unknown',
        entryUtc: entryTime,
        exitUtc: entryTime + (dwell * 60 * 1000),
        dwellMinutes: dwell
      });
    }
    return mockData;
  }
}
