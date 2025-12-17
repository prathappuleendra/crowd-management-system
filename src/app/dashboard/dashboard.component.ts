import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartOptions } from 'chart.js';
import { AnalyticsService } from '../services/analytics.service';
import { WebsocketService } from '../services/websocket.service';
import { Subscription } from 'rxjs';


@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  isBrowser: boolean;
  liveOccupancy: number = 0;
  footfall: number = 0;
  dwellTime: string = '00min 00sec';

  private siteSubscription: Subscription = new Subscription();
  private wsSubscription: Subscription = new Subscription();
  private currentSiteId: string = '';

  // Overall Occupancy Chart
  public occupancyChartData: ChartConfiguration<'line'>['data'] = {
    labels: ['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
    datasets: [
      {
        data: [150, 160, 155, 170, 165, 180, 185, 175, 190, 200],
        label: 'Occupancy',
        fill: true,
        tension: 0.4,
        borderColor: '#009688',
        backgroundColor: 'rgba(0, 150, 136, 0.1)',
        pointRadius: 0
      }
    ]
  };

  public occupancyChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { mode: 'index', intersect: false }
    },
    scales: {
      x: { grid: { display: false, drawTicks: false } },
      y: { min: 0 }
    }
  };

  // Demographics Pie Chart
  public demographicsPieData: ChartConfiguration<'doughnut'>['data'] = {
    labels: ['Males', 'Females'],
    datasets: [
      {
        data: [55, 45],
        backgroundColor: ['#80cbc4', '#b2dfdb'],
        hoverBackgroundColor: ['#4db6ac', '#80cbc4'],
        borderWidth: 0
      }
    ]
  };

  public demographicsPieOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '75%',
    plugins: { legend: { display: false } }
  };

  // Demographics Line Chart
  public demogLineChartData: ChartConfiguration<'line'>['data'] = {
    labels: ['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
    datasets: [
      {
        data: [180, 185, 190, 195, 200, 205, 210, 215, 220, 225],
        label: 'Male',
        borderColor: '#80cbc4',
        backgroundColor: 'rgba(128, 203, 196, 0.2)',
        fill: true,
        tension: 0.4,
        pointRadius: 0
      },
      {
        data: [140, 145, 150, 155, 160, 165, 170, 175, 180, 185],
        label: 'Female',
        borderColor: '#b2dfdb',
        backgroundColor: 'rgba(178, 223, 219, 0.2)',
        fill: true,
        tension: 0.4,
        pointRadius: 0
      }
    ]
  };

  public demogLineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: true, position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8 } }
    },
    scales: {
      x: { grid: { display: false } },
      y: { min: 0 }
    }
  };

  constructor(
    private analyticsService: AnalyticsService,
    private wsService: WebsocketService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit() {
    if (this.isBrowser) {
      // Listen for site changes
      this.siteSubscription = this.analyticsService.site$.subscribe(siteId => {
        this.currentSiteId = siteId;
        this.fetchData();
      });

      // Realtime Updates
      this.wsSubscription.add(
        this.wsService.listen<any>('entry').subscribe(() => {
          this.liveOccupancy++;
          this.footfall++; // Assuming footfall increases on entry too
        })
      );

      this.wsSubscription.add(
        this.wsService.listen<any>('exit').subscribe(() => {
          if (this.liveOccupancy > 0) this.liveOccupancy--;
        })
      );
    }
  }

  ngOnDestroy() {
    this.siteSubscription.unsubscribe();
    this.wsSubscription.unsubscribe();
  }

  fetchData() {
    // Calculate Today's Time Range
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const currentMs = now.getTime();

    const filter: any = {
      fromUtc: startOfDay,
      toUtc: currentMs
    };

    if (this.currentSiteId) {
      filter.siteId = this.currentSiteId;
    }

    this.analyticsService.getDwellTime(filter).subscribe({
      next: (res) => {
        // Handle various response structures
        this.dwellTime = res?.dwellTime || res?.avgDwellTime || res?.average || '00min 00sec';
      }
    });

    this.analyticsService.getFootfall(filter).subscribe({
      next: (res) => {
        // Handle various response structures
        this.footfall = res?.footfall || res?.total || res?.count || 0;
      }
    });

    this.analyticsService.getOccupancy(filter).subscribe({
      next: (res) => {
        // Handle various response structures
        if (res?.live !== undefined) this.liveOccupancy = res.live;
        else if (res?.occupancy !== undefined) this.liveOccupancy = res.occupancy;
        else if (res?.current !== undefined) this.liveOccupancy = res.current;

        if (res?.series && Array.isArray(res.series)) {
          // Assumption: series is objects with { time, value } or similar. 
          // Or it could be { labels: [], data: [] }
          // Let's handle { labels: [], data: [] } which is common for charts
          if (res.series.labels && res.series.data) {
            this.occupancyChartData = {
              ...this.occupancyChartData,
              labels: res.series.labels,
              datasets: [{ ...this.occupancyChartData.datasets[0], data: res.series.data }]
            };
          } else {
            // Fallback: assume straight array of values, keep static labels or generate 
            // Or map [{ time, value }]
            const labels = res.series.map((d: any) => d.time || d.label || '');
            const data = res.series.map((d: any) => d.value || d.count || d);
            if (data.length > 0) {
              this.occupancyChartData = {
                ...this.occupancyChartData,
                labels: labels.length ? labels : this.occupancyChartData.labels,
                datasets: [{ ...this.occupancyChartData.datasets[0], data: data }]
              };
            }
          }
        }
      }
    });

    this.analyticsService.getDemographics(filter).subscribe({
      next: (res) => {
        // Update Pie Chart
        if (res?.male !== undefined && res?.female !== undefined) {
          this.demographicsPieData = {
            ...this.demographicsPieData,
            datasets: [{ ...this.demographicsPieData.datasets[0], data: [res.male, res.female] }]
          };
        } else if (res?.pie) {
          // handle pie object structure
          this.demographicsPieData = {
            ...this.demographicsPieData,
            datasets: [{ ...this.demographicsPieData.datasets[0], data: res.pie }]
          };
        }

        // Update Line Chart
        if (res?.series) {
          // Check for Male/Female series arrays
          const maleSeries = res.series.male || res.series.find((s: any) => s.name === 'Male')?.data;
          const femaleSeries = res.series.female || res.series.find((s: any) => s.name === 'Female')?.data;
          const labels = res.series.labels || res.series.times;

          if (maleSeries && femaleSeries) {
            this.demogLineChartData = {
              ...this.demogLineChartData,
              labels: labels || this.demogLineChartData.labels,
              datasets: [
                { ...this.demogLineChartData.datasets[0], data: maleSeries },
                { ...this.demogLineChartData.datasets[1], data: femaleSeries }
              ]
            };
          }
        }
      }
    });
  }
}
