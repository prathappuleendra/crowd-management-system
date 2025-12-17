import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {

  username = '';
  password = '';
  showPassword = false;
  errorMsg = '';
  isLoading = false;

  constructor(private authService: AuthService, private router: Router) { }

  login() {
    if (!this.username || !this.password) {
      this.errorMsg = 'Please enter valid credentials.';
      return;
    }

    this.isLoading = true;
    this.errorMsg = '';

    this.authService.login({ username: this.username, password: this.password }).subscribe({
      next: () => {
        this.isLoading = false;
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading = false;
        console.error('API Login failed', err);

        let detailedMsg = 'Please enter valid credentials.'; // Default generic message

        if (err.status === 0) {
          detailedMsg = 'Network Error. Server unreachable.';
        } else if (err.status === 401 || err.status === 403) {
          detailedMsg = 'Invalid credentials. Please try again.';
        } else if (err.error && err.error.message) {
          detailedMsg = err.error.message;
        }

        this.errorMsg = detailedMsg;
      }
    });
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }
}
