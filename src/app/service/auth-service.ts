import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';

export interface User {
  id: string;
  username: string;
  email: string;
  profileImage?: string;
}

export interface AuthResponse {
  user: User;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private usersKey = 'registeredUsers';
  private userKey = 'currentUser';
  private ordersKey = 'userOrders';
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor() {
    this.loadUserFromStorage();
  }

  register(data: RegisterData): Observable<{ message: string }> {
    const users = this.getUsersFromStorage();
    if (users.find((u: any) => u.email === data.email)) {
      return throwError(() => new Error('User already exists'));
    }
    const newUser: User = {
      id: Date.now().toString(),
      username: data.username,
      email: data.email,
    };
    const userWithPassword = { ...newUser, password: data.password };
    users.push(userWithPassword);
    localStorage.setItem(this.usersKey, JSON.stringify(users));
    this.setCurrentUser(newUser);
    return of({ message: 'User registered successfully' });
  }

  login(data: LoginData): Observable<AuthResponse> {
    const users = this.getUsersFromStorage();
    const user = users.find(
      (u: any) => u.email === data.email && u.password === data.password
    );
    if (!user) {
      return throwError(() => new Error('Invalid credentials'));
    }
    const { password, ...userWithoutPassword } = user;
    this.setCurrentUser(userWithoutPassword);
    return of({ user: userWithoutPassword });
  }

  logout(): void {
    this.removeCurrentUser();
    this.currentUserSubject.next(null);
  }

  isAuthenticated(): boolean {
    return this.getCurrentUser() !== null;
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  getToken(): string | null {
    return null; // No token in local auth
  }

  getMe(): Observable<User> {
    const user = this.getCurrentUser();
    if (user) {
      return of(user);
    } else {
      return throwError(() => new Error('User not authenticated'));
    }
  }

  updateProfile(data: any): Observable<User> {
    const user = this.getCurrentUser();
    if (!user) {
      return throwError(() => new Error('User not authenticated'));
    }
    // Update user in localStorage
    const users = this.getUsersFromStorage();
    const userIndex = users.findIndex((u: any) => u.id === user.id);
    if (userIndex >= 0) {
      users[userIndex] = { ...users[userIndex], ...data };
      localStorage.setItem(this.usersKey, JSON.stringify(users));
    }
    // Update the BehaviorSubject
    const updatedUser = { ...user, ...data };
    this.setCurrentUser(updatedUser);
    return of(updatedUser);
  }

  private getUsersFromStorage(): any[] {
    const usersStr = localStorage.getItem(this.usersKey);
    return usersStr ? JSON.parse(usersStr) : [];
  }

  private setCurrentUser(user: User): void {
    localStorage.setItem(this.userKey, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  private removeCurrentUser(): void {
    localStorage.removeItem(this.userKey);
  }

  private loadUserFromStorage(): void {
    const userStr = localStorage.getItem(this.userKey);
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        this.currentUserSubject.next(user);
      } catch (e) {
        console.error('Error parsing user from localStorage', e);
        this.removeCurrentUser();
      }
    }
  }

  // Local storage methods for orders
  saveOrderToLocal(order: any): void {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return;

    // Get all orders from all users (not filtered)
    const ordersStr = localStorage.getItem(this.ordersKey);
    let allOrders: any[] = [];
    if (ordersStr) {
      try {
        allOrders = JSON.parse(ordersStr);
      } catch (e) {
        console.error('Error parsing orders from localStorage', e);
        allOrders = [];
      }
    }

    const orderWithUserId = { ...order, userId: currentUser.id };

    // Check if order already exists for this user
    const existingOrderIndex = allOrders.findIndex(
      (o) => o._id === order._id && o.userId === currentUser.id
    );

    if (existingOrderIndex >= 0) {
      // Update existing order
      allOrders[existingOrderIndex] = orderWithUserId;
    } else {
      // Add new order
      allOrders.push(orderWithUserId);
    }

    localStorage.setItem(this.ordersKey, JSON.stringify(allOrders));
  }

  getOrdersFromLocal(): any[] {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return [];

    const ordersStr = localStorage.getItem(this.ordersKey);
    if (!ordersStr) return [];

    try {
      const allOrders = JSON.parse(ordersStr);
      return allOrders.filter((order: any) => order.userId === currentUser.id);
    } catch (e) {
      console.error('Error parsing orders from localStorage', e);
      return [];
    }
  }

  getOrderFromLocal(orderId: string): any | null {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return null;

    const ordersStr = localStorage.getItem(this.ordersKey);
    if (!ordersStr) return null;

    try {
      const allOrders = JSON.parse(ordersStr);
      return (
        allOrders.find(
          (order: any) =>
            order._id === orderId && order.userId === currentUser.id
        ) || null
      );
    } catch (e) {
      console.error('Error parsing orders from localStorage', e);
      return null;
    }
  }

  clearUserOrders(): void {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return;

    const ordersStr = localStorage.getItem(this.ordersKey);
    if (!ordersStr) return;

    try {
      const allOrders = JSON.parse(ordersStr);
      const filteredOrders = allOrders.filter(
        (order: any) => order.userId !== currentUser.id
      );
      localStorage.setItem(this.ordersKey, JSON.stringify(filteredOrders));
    } catch (e) {
      console.error('Error clearing orders from localStorage', e);
    }
  }

  // Method to get all orders from all users (for debugging/admin purposes)
  getAllOrdersFromLocal(): any[] {
    const ordersStr = localStorage.getItem(this.ordersKey);
    if (!ordersStr) return [];

    try {
      return JSON.parse(ordersStr);
    } catch (e) {
      console.error('Error parsing orders from localStorage', e);
      return [];
    }
  }
}
