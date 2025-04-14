import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ClickOutsideDirective } from '../../directives/click-outside.directive';
import { LanguageSelectorComponent } from '../language-selector/language-selector.component';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    ClickOutsideDirective,
    LanguageSelectorComponent,
    ThemeToggleComponent
  ],
  templateUrl: './user-management.component.html',
  styleUrl: './user-management.component.scss'
})
export class UserManagementComponent implements OnInit {
  users: User[] = [];
  filteredUsers: User[] = [];
  searchTerm = '';
  showUserMenu = false;
  username = '';
  isAdmin = false;
  loading = false;
  
  // Edit user
  showEditModal = false;
  editForm: FormGroup;
  userBeingEdited: User | null = null;
  
  // Reset password
  showResetPasswordModal = false;
  resetPasswordForm: FormGroup;
  userBeingReset: User | null = null;

  constructor(
    private userService: UserService,
    private authService: AuthService,
    private toastService: ToastService,
    private fb: FormBuilder,
    public router: Router
  ) {
    this.editForm = this.createEditForm();
    this.resetPasswordForm = this.createResetPasswordForm();
  }

  ngOnInit(): void {
    this.loadUsername();
    this.loadUsers();
  }

  createEditForm(): FormGroup {
    return this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      poste: [''],
      isAdmin: [false]
    });
  }
  
  createResetPasswordForm(): FormGroup {
    return this.fb.group({
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    }, {
      validators: this.passwordMatchValidator
    });
  }
  
  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    
    return password === confirmPassword ? null : { passwordMismatch: true };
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

  loadUsers(): void {
    this.loading = true;
    this.userService.getAllUsers().subscribe({
      next: (users) => {
        this.users = users;
        this.filteredUsers = [...this.users];
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading users:', error);
        this.toastService.error('Failed to load users');
        this.loading = false;
      }
    });
  }

  searchUsers(): User[] {
    if (!this.searchTerm.trim()) {
      this.filteredUsers = [...this.users];
      return this.filteredUsers;
    }

    const term = this.searchTerm.toLowerCase().trim();
    this.filteredUsers = this.users.filter(user => 
      user.username.toLowerCase().includes(term) || 
      user.email.toLowerCase().includes(term) || 
      (user.firstName && user.firstName.toLowerCase().includes(term)) || 
      (user.lastName && user.lastName.toLowerCase().includes(term))
    );
    return this.filteredUsers;
  }

  toggleUserStatus(user: User): void {
    this.loading = true;
    this.userService.toggleUserStatus(user.id!, user.isDisabled).subscribe({
      next: (updatedUser) => {
        this.toastService.success(user.isDisabled ? 
          'USER_MANAGEMENT.USER_ENABLED' : 
          'USER_MANAGEMENT.USER_DISABLED');
        
        // Update user in the list
        const index = this.users.findIndex(u => u.id === user.id);
        if (index !== -1) {
          this.users[index] = updatedUser;
          // Apply search filtering if there's a search term
          if (this.searchTerm) {
            this.searchUsers();
          } else {
            this.filteredUsers = [...this.users];
          }
        }
        
        this.loading = false;
      },
      error: (error) => {
        console.error('Error toggling user status:', error);
        this.toastService.error('USER_MANAGEMENT.STATUS_UPDATE_ERROR');
        this.loading = false;
      }
    });
  }

  openEditModal(user: User): void {
    this.userBeingEdited = { ...user };
    this.editForm.patchValue({
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      poste: user.poste,
      isAdmin: user.isAdmin
    });
    this.showEditModal = true;
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.userBeingEdited = null;
    this.editForm.reset();
  }
  
  openResetPasswordModal(user: User): void {
    this.userBeingReset = { ...user };
    this.resetPasswordForm.reset();
    this.showResetPasswordModal = true;
  }
  
  closeResetPasswordModal(): void {
    this.showResetPasswordModal = false;
    this.userBeingReset = null;
    this.resetPasswordForm.reset();
  }
  
  resetPassword(): void {
    if (this.resetPasswordForm.invalid || !this.userBeingReset || !this.userBeingReset.id) {
      return;
    }
    
    this.loading = true;
    const newPassword = this.resetPasswordForm.value.password;
    
    this.userService.resetUserPassword(this.userBeingReset.id, newPassword).subscribe({
      next: () => {
        this.toastService.success('USER_MANAGEMENT.PASSWORD_RESET_SUCCESS');
        this.closeResetPasswordModal();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error resetting password:', error);
        this.toastService.error('USER_MANAGEMENT.PASSWORD_RESET_ERROR');
        this.loading = false;
      }
    });
  }

  saveUser(): void {
    if (this.editForm.invalid || !this.userBeingEdited) {
      return;
    }

    this.loading = true;
    // Create a copy of the user being edited
    const userCopy = { ...this.userBeingEdited };
    
    // Remove the password to prevent it from being sent as undefined/null
    delete userCopy.password;
    
    const updatedUser: User = {
      ...userCopy,
      username: this.editForm.value.username,
      email: this.editForm.value.email,
      firstName: this.editForm.value.firstName,
      lastName: this.editForm.value.lastName,
      poste: this.editForm.value.poste,
      isAdmin: this.editForm.value.isAdmin
    };

    this.userService.updateUser(updatedUser).subscribe({
      next: (result) => {
        this.toastService.success('USER_MANAGEMENT.USER_UPDATED');
        
        // Update user in the list
        const index = this.users.findIndex(u => u.id === result.id);
        if (index !== -1) {
          this.users[index] = result;
          // Apply search filtering if there's a search term
          if (this.searchTerm) {
            this.searchUsers();
          } else {
            this.filteredUsers = [...this.users];
          }
        }
        
        this.closeEditModal();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error updating user:', error);
        this.toastService.error('USER_MANAGEMENT.UPDATE_ERROR');
        this.loading = false;
      }
    });
  }

  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
  }

  closeUserMenu(): void {
    this.showUserMenu = false;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
