import { api } from './client'

export interface User {
  _id: string
  name: string
  email: string
  role: string
}

export async function getUserById(userId: string): Promise<User> {
  const response = await api<User>(`/api/users/${userId}`)
  return response
}

export async function getAllUsers() {
  return api('/api/users', {
    method: 'GET',
  })
}

export async function createAdminUser(userData: {
  role: 'admin' | 'events_office'
  email: string
  password: string
  adminName?: string
  eventName?: string
}) {
  return api('/api/users/create-admin', {
    method: 'POST',
    body: JSON.stringify(userData),
    headers: {
      'Content-Type': 'application/json',
    },
  })
}

export async function deleteUser(userId: string) {
  return api(`/api/users/${userId}`, {
    method: 'DELETE',
  })
}

export async function toggleUserStatus(userId: string) {
  return api(`/api/users/${userId}/toggle-status`, {
    method: 'PATCH',
  })
}

export interface Professor {
  _id: string
  firstName: string
  lastName: string
  email: string
  fullName: string
}

export async function getAllProfessors(): Promise<{ professors: Professor[] }> {
  return api('/api/users/professors', {
    method: 'GET',
  })
}