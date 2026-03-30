import { prisma } from "@/lib/db"
import { createUserDefaults, isDatabaseEmpty } from "@/models/defaults"
import { User } from "@/prisma/client"

export async function getOrCreateTelegramUser(telegramId: number, firstName: string, username?: string): Promise<User> {
  const email = `telegram_${telegramId}@taxhacker.bot`
  const name = username ? `@${username}` : firstName

  const existing = await prisma.user.findUnique({ where: { email } })

  if (existing) {
    return existing
  }

  const user = await prisma.user.create({
    data: {
      email,
      name,
      membershipPlan: "unlimited",
      emailVerified: true,
    },
  })

  await createUserDefaults(user.id)
  return user
}

export async function getTelegramUser(telegramId: number): Promise<User | null> {
  const email = `telegram_${telegramId}@taxhacker.bot`
  return await prisma.user.findUnique({ where: { email } })
}
