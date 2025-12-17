import { Routes, Router } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { LayoutComponent } from './layout/layout.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { CrowdEntriesComponent } from './crowd-entries/crowd-entries.component';
import { inject } from '@angular/core';
import { AuthService } from './services/auth.service';

export const routes: Routes = [
    { path: 'login', component: LoginComponent },
    {
        path: '',
        component: LayoutComponent,
        canActivate: [
            () => {
                const auth = inject(AuthService);
                const router = inject(Router);
                return auth.isLoggedIn() || router.createUrlTree(['/login']);
            }
        ],
        children: [
            { path: 'dashboard', component: DashboardComponent },
            { path: 'entries', component: CrowdEntriesComponent },
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
    },
    { path: '**', redirectTo: 'login' }
];
