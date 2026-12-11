import apiClient from './client';
import type { User } from '../types';

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export const authApi = {
  register: (email: string, username: string, password: string): Promise<User> =>
    apiClient.post('/auth/register', { email, username, password }).then((r) => r.data),

  login: (email: string, password: string): Promise<LoginResponse> =>
    apiClient.post('/auth/login', { email, password }).then((r) => r.data),
};
