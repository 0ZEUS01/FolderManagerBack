import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/user.model';
import { ClickOutsideDirective } from '../../directives/click-outside.directive';
import { TranslateModule } from '@ngx-translate/core';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';
import { LanguageSelectorComponent } from '../language-selector/language-selector.component';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    ClickOutsideDirective, 
    TranslateModule,
    ThemeToggleComponent,
    LanguageSelectorComponent
  ]
})
export class ProfileComponent implements OnInit {
  user: User | null = null;
  isEditing = false;
  isChangingPassword = false;
  errorMessage = '';
  successMessage = '';
  showUserMenu = false;
  username: string = '';
  isAdmin: boolean = false;

  editForm = {
    username: '',
    email: '',
    firstName: '',
    lastName: '',
    poste: ''
  };

  passwordForm = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  };

  constructor(
    private authService: AuthService,
    public router: Router
  ) {}

  ngOnInit(): void {
    this.loadUserProfile();
    this.loadUsername();
  }

  loadUserProfile(): void {
    this.user = this.authService.getCurrentUser();
    if (this.user) {
      this.editForm.username = this.user.username;
      this.editForm.email = this.user.email;
      this.editForm.firstName = this.user.firstName;
      this.editForm.lastName = this.user.lastName;
      this.editForm.poste = this.user.poste || '';
      
      // Also update the header username
      this.username = this.user.username;
      this.isAdmin = this.user.isAdmin;
    }
  }

  loadUsername(): void {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.username = user.username;
      this.isAdmin = user.isAdmin || false;
    } else {
      this.username = 'User';
      this.isAdmin = false;
    }
  }

  startEditing(): void {
    this.isEditing = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  cancelEditing(): void {
    this.isEditing = false;
    this.loadUserProfile();
  }

  saveProfile(): void {
    if (!this.editForm.username || !this.editForm.email || !this.editForm.firstName || !this.editForm.lastName) {
      this.errorMessage = 'Please fill in all required fields';
      return;
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.editForm.email)) {
      this.errorMessage = 'Please enter a valid email address';
      return;
    }

    this.authService.updateProfile(
      this.editForm.username, 
      this.editForm.email,
      this.editForm.firstName,
      this.editForm.lastName,
      this.editForm.poste
    )
      .subscribe({
        next: () => {
          this.isEditing = false;
          this.successMessage = 'Profile updated successfully';
          this.loadUserProfile();
          this.loadUsername();
        },
        error: (error) => {
          if (error.status === 400) {
            const errorMessage = error.error.error;
            if (errorMessage === 'Username already exists') {
              this.errorMessage = 'This username is already taken. Please choose another one.';
            } else if (errorMessage === 'Email already exists') {
              this.errorMessage = 'This email is already registered. Please use a different email address.';
            } else {
              this.errorMessage = errorMessage || 'Failed to update profile';
            }
          } else {
            this.errorMessage = 'An unexpected error occurred';
          }
        }
      });
  }

  startPasswordChange(): void {
    this.isChangingPassword = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  cancelPasswordChange(): void {
    this.isChangingPassword = false;
    this.passwordForm = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    };
  }

  changePassword(): void {
    if (!this.passwordForm.currentPassword || !this.passwordForm.newPassword || !this.passwordForm.confirmPassword) {
      this.errorMessage = 'Please fill in all fields';
      return;
    }

    if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
      this.errorMessage = 'New passwords do not match';
      return;
    }

    this.authService.changePassword(this.passwordForm.currentPassword, this.passwordForm.newPassword)
      .subscribe({
        next: () => {
          this.isChangingPassword = false;
          this.successMessage = 'Password changed successfully';
          this.passwordForm = {
            currentPassword: '',
            newPassword: '',
            confirmPassword: ''
          };
        },
        error: (error) => {
          this.errorMessage = error.error.message || 'Failed to change password';
        }
      });
  }

  closeUserMenu(): void {
    this.showUserMenu = false;
  }

  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
  }

  logout(): void {
    this.showUserMenu = false;
    this.authService.logout();
  }
} 