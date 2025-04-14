import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, tap, finalize, catchError, throwError } from 'rxjs';
import { User } from '../models/user.model';
import { environment } from '../../environments/environment';
import { Router } from '@angular/router';

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  poste?: string;
  isAdmin: boolean;
  isDisabled: boolean;
  entityId?: number;
}

export interface RegisterResponse {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  poste?: string;
  isAdmin: boolean;
  isDisabled: boolean;
  entityId: number;
}

interface AuthResponse {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  poste?: string;
  entityId: number;
  isAdmin: boolean;
  isDisabled: boolean;
  entityName?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private currentUserSubject: BehaviorSubject<User | null>;
  public currentUser$: Observable<User | null>;
  private readonly TOKEN_KEY = 'auth_token';
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(this.hasValidToken());

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    this.currentUserSubject = new BehaviorSubject<User | null>(
      this.getStoredUser()
    );
    this.currentUser$ = this.currentUserSubject.asObservable();

    // Check if we have a valid token on startup
    if (this.hasValidToken()) {
      this.isAuthenticatedSubject.next(true);
    }
  }

  private getStoredUser(): User | null {
    const storedUser = localStorage.getItem('currentUser');
    return storedUser ? JSON.parse(storedUser) : null;
  }

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });
  }

  login(usernameOrEmail: string, password: string): Observable<AuthResponse> {
    const credentials = btoa(`${usernameOrEmail}:${password}`);
    const headers = this.getHeaders().set('Authorization', `Basic ${credentials}`);

    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, {}, { headers })
      .pipe(
        tap(response => {
          if (response) {
            // Store the credentials as token (since we're using Basic Auth)
            localStorage.setItem(this.TOKEN_KEY, credentials);
            this.isAuthenticatedSubject.next(true);
            
            // Store user info from response
            const user: User = {
              id: response.id,
              username: response.username,
              email: response.email,
              firstName: response.firstName,
              lastName: response.lastName,
              poste: response.poste,
              entity: {
                id: response.entityId,
                name: response.entityName || 'Default Entity'
              },
              isAdmin: response.isAdmin,
              isDisabled: response.isDisabled
            };
            localStorage.setItem('currentUser', JSON.stringify(user));
            this.currentUserSubject.next(user);
            
            // Navigate to dashboard
            this.router.navigate(['/dashboard']);
          }
        }),
        catchError(error => {
          return throwError(() => error);
        })
      );
  }

  register(username: string, email: string, password: string, firstName: string, lastName: string, poste: string | null, isAdmin: boolean, isDisabled: boolean): Observable<RegisterResponse> {
    const request: RegisterRequest = {
      username,
      email,
      password,
      firstName,
      lastName,
      poste: poste || undefined,
      isAdmin,
      isDisabled,
      entityId: 1
    };
    
    // Get the current auth token and add it to headers
    const token = this.getToken();
    let headers = this.getHeaders();
    if (token) {
      headers = headers.set('Authorization', `Basic ${token}`);
    }
    
    const url = `${this.apiUrl}/auth/register`;
    
    return this.http.post<RegisterResponse>(url, request, { 
      headers,
      withCredentials: true
    });
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return this.hasValidToken();
  }

  isAuthenticated$(): Observable<boolean> {
    return this.isAuthenticatedSubject.asObservable();
  }

  private hasValidToken(): boolean {
    const token = this.getToken();
    return !!token;
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  updateProfile(username: string, email: string, firstName: string, lastName: string, poste: string): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/auth/profile`, { username, email, firstName, lastName, poste })
      .pipe(
        tap(user => {
          // Update the stored user information
          localStorage.setItem('currentUser', JSON.stringify(user));
          this.currentUserSubject.next(user);

          // Update the authentication token with the new username
          const currentToken = this.getToken();
          if (currentToken) {
            const [, password] = atob(currentToken).split(':');
            const newToken = btoa(`${username}:${password}`);
            localStorage.setItem(this.TOKEN_KEY, newToken);
          }
        })
      );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/auth/change-password`, {
      currentPassword,
      newPassword
    }).pipe(
      tap(() => {
        // Update the authentication token with the new password
        const currentToken = this.getToken();
        if (currentToken) {
          const [username] = atob(currentToken).split(':');
          const newToken = btoa(`${username}:${newPassword}`);
          localStorage.setItem(this.TOKEN_KEY, newToken);
        }
      })
    );
  }
}
