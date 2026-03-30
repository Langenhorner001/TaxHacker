import TelegramBot, { Message } from "node-telegram-bot-api"
import { getOrCreateTelegramUser } from "../auth"
import { prisma } from "@/lib/db"

export async function handleStats(bot: TelegramBot, msg: Message) {
  const chatId = msg.chat.id

  try {
    const user = await getOrCreateTelegramUser(msg.from!.id, msg.from?.first_name || "User", msg.from?.username)

    const now = new Date()
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)

    const [monthlyTxs, totalCount, unsortedCount] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          userId: user.id,
          issuedAt: { gte: firstDayOfMonth, lte: lastDayOfMonth },
        },
      }),
      prisma.transaction.count({ where: { userId: user.id } }),
      prisma.file.count({ where: { userId: user.id, isReviewed: false } }),
    ])

    const expenses = monthlyTxs.filter((t) => t.type !== "income")
    const income = monthlyTxs.filter((t) => t.type === "income")

    const totalExpenses = expenses.reduce((sum, t) => sum + (t.total || 0), 0)
    const totalIncome = income.reduce((sum, t) => sum + (t.total || 0), 0)

    const monthName = now.toLocaleDateString("en-US", { month: "long", year: "numeric" })

    const categoryMap: Record<string, number> = {}
    for (const tx of expenses) {
      const cat = tx.categoryCode || "other"
      categoryMap[cat] = (categoryMap[cat] || 0) + (tx.total || 0)
    }

    const topCategories = Object.entries(categoryMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)

    let text = `📊 <b>Stats — ${monthName}</b>\n\n`
    text += `💸 Expenses: <code>${(totalExpenses / 100).toFixed(2)}</code>\n`
    text += `💰 Income: <code>${(totalIncome / 100).toFixed(2)}</code>\n`
    text += `📝 Is mahine ke transactions: ${monthlyTxs.length}\n`
    text += `📦 Total transactions: ${totalCount}\n`

    if (unsortedCount > 0) {
      text += `\n⚠️ <b>${unsortedCount} files</b> pending analysis mein hain\n`
    }

    if (topCategories.length > 0) {
      text += `\n🏷 <b>Top Categories:</b>\n`
      for (const [cat, amount] of topCategories) {
        text += `• ${cat}: ${(amount / 100).toFixed(2)}\n`
      }
    }

    await bot.sendMessage(chatId, text, { parse_mode: "HTML" })
  } catch (error) {
    console.error("Error in /stats:", error)
    await bot.sendMessage(chatId, "⚠️ Stats load karne mein error hua.")
  }
}
