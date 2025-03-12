import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { User } from '../models/user.model';
import { environment } from '../../environments/environment';

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  entityId?: number;
}

export interface RegisterResponse {
  id: number;
  username: string;
  email: string;
  entityId: number;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private currentUserSubject: BehaviorSubject<User | null>;
  public currentUser$: Observable<User | null>;

  constructor(private http: HttpClient) {
    console.log('Environment:', environment);
    console.log('API URL from environment:', this.apiUrl);
    console.log('Registration endpoint will be:', `${this.apiUrl}/auth/register`);
    
    this.currentUserSubject = new BehaviorSubject<User | null>(
      this.getStoredUser()
    );
    this.currentUser$ = this.currentUserSubject.asObservable();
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

  login(username: string, password: string): Observable<any> {
    const credentials = btoa(`${username}:${password}`);
    const headers = this.getHeaders().set('Authorization', `Basic ${credentials}`);
    const url = `${this.apiUrl}/auth/login`;
    console.log('Login URL:', url);
    
    return this.http.post<any>(url, {}, { 
      headers,
      observe: 'response',
      responseType: 'json' as 'json'
    }).pipe(
      tap(response => {
        this.setAuthToken(credentials);
        
        // If we have a JSON response with user details
        if (response.body && response.body.id) {
          const user: User = {
            id: response.body.id,
            username: response.body.username,
            email: response.body.email
          };
          localStorage.setItem('currentUser', JSON.stringify(user));
          this.currentUserSubject.next(user);
        } else {
          // If we just have a successful login without user details
          const user: User = {
            id: 0,
            username: username,
            email: ''
          };
          localStorage.setItem('currentUser', JSON.stringify(user));
          this.currentUserSubject.next(user);
        }
      })
    );
  }

  register(username: string, email: string, password: string): Observable<RegisterResponse> {
    const request: RegisterRequest = {
      username,
      email,
      password,
      entityId: 1
    };
    
    const headers = this.getHeaders();
    const url = `${this.apiUrl}/auth/register`;
    
    console.log('Registration request:', {
      url,
      headers: headers.keys(),
      body: request
    });
    
    return this.http.post<RegisterResponse>(url, request, { 
      headers,
      withCredentials: false
    });
  }

  logout(): void {
    this.removeAuthToken();
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
  }

  setAuthToken(token: string): void {
    localStorage.setItem('auth_token', token);
  }

  getAuthToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  removeAuthToken(): void {
    localStorage.removeItem('auth_token');
  }

  isLoggedIn(): boolean {
    return !!this.getAuthToken();
  }

  isAuthenticated(): boolean {
    return this.isLoggedIn();
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }
}
