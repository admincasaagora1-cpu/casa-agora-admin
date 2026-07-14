import type { UserRole } from '@/types/database'

export function hasPermission(role: UserRole, requiredRole: UserRole): boolean {
  const hierarchy: Record<UserRole, number> = {
    cocina: 1,
    mesero: 2,
    cajero: 3,
    admin: 10,
  }
  return hierarchy[role] >= hierarchy[requiredRole]
}

export function canAccessMenu(role: UserRole, menuPermissions: string[]): boolean {
  return menuPermissions.includes(role)
}
