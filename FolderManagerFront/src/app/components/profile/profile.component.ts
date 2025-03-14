import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/user.model';
import { ClickOutsideDirective } from '../../directives/click-outside.directive';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ClickOutsideDirective]
})
export class ProfileComponent implements OnInit {
  user: User | null = null;
  isEditing = false;
  isChangingPassword = false;
  errorMessage = '';
  successMessage = '';
  showUserMenu = false;
  username: string = '';

  editForm = {
    username: '',
    email: ''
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
    }
  }

  loadUsername(): void {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.username = user.username;
    } else {
      this.username = 'User';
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
    if (!this.editForm.username || !this.editForm.email) {
      this.errorMessage = 'Please fill in all fields';
      return;
    }

    this.authService.updateProfile(this.editForm.username, this.editForm.email)
      .subscribe({
        next: () => {
          this.isEditing = false;
          this.successMessage = 'Profile updated successfully';
          this.loadUserProfile();
          this.loadUsername();
        },
        error: (error) => {
          this.errorMessage = error.error.message || 'Failed to update profile';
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