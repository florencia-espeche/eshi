export const DELETED_DOMAIN: string
export const IN_PROGRESS: string[]
export function anonymizedEmail(userId: string): string
export function isAnonymized(email: string | null | undefined): boolean
export function avatarPublicIds(user: { id: string; image?: string | null }): string[]

export interface AccountStatus { hasPassword: boolean; isAdmin: boolean; ordersInProgress: number; deleted: boolean }
export function accountStatus(prisma: any, userId: string): Promise<AccountStatus | null>

export interface DeletionSummary {
  reviews: number; wishlist: number; sessions: number; linkedAccounts: number
  addressesDeleted: number; addressesAnonymized: number
  resetTokens: number; newsletter: number; contactMessages: number
  orders: { total: number; byStatus: Record<string, number> }
}
export type DeletionResult =
  | { ok: true; summary?: DeletionSummary; alreadyDeleted?: boolean; dryRun?: boolean; avatarError?: unknown }
  | { ok: false; reason: 'not_found' | 'admin' | 'orders_in_progress'; ordersInProgress?: number }

export interface DeletionOptions {
  cancelPending?: (orderId: string) => Promise<unknown>
  deleteAvatar?: (user: { id: string; image: string | null; publicIds: string[] }) => Promise<unknown>
  dryRun?: boolean
  force?: boolean
}
export function deleteUserAccount(prisma: any, userId: string, opts?: DeletionOptions): Promise<DeletionResult>
