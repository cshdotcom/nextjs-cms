import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Force re-creation of PrismaClient to pick up schema changes
if (globalForPrisma.prisma) {
  // Check if the existing client has the new models
  if (!(globalForPrisma.prisma as Record<string, unknown>).visitRecord || !(globalForPrisma.prisma as Record<string, unknown>).announcement) {
    globalForPrisma.prisma = undefined;
  }
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db