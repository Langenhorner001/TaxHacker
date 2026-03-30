import TelegramBot, { Message } from "node-telegram-bot-api"
import { getOrCreateTelegramUser } from "../auth"
import { prisma } from "@/lib/db"

const BOT_START_TIME = Date.now()

function formatUptime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  const parts = []
  if (days > 0) parts.push(`${days}d`)
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}m`)
  parts.push(`${seconds}s`)
  return parts.join(" ")
}

export async function handlePing(bot: TelegramBot, msg: Message) {
  const chatId = msg.chat.id
  const start = Date.now()

  const sentMsg = await bot.sendMessage(chatId, "🏓 Pong!")
  const latency = Date.now() - start

  await bot.editMessageText(
    `🏓 <b>Pong!</b>\n\n⚡ Latency: <code>${latency}ms</code>\n🤖 Bot: Online`,
    {
      chat_id: chatId,
      message_id: sentMsg.message_id,
      parse_mode: "HTML",
    }
  )
}

export async function handleStatus(bot: TelegramBot, msg: Message) {
  const chatId = msg.chat.id

  const loadingMsg = await bot.sendMessage(chatId, "🔄 Status check ho raha hai...")

  try {
    const user = await getOrCreateTelegramUser(
      msg.from!.id,
      msg.from?.first_name || "User",
      msg.from?.username
    )

    const dbStart = Date.now()
    const [txCount, fileCount, pendingCount, categoryCount] = await Promise.all([
      prisma.transaction.count({ where: { userId: user.id } }),
      prisma.file.count({ where: { userId: user.id } }),
      prisma.file.count({ where: { userId: user.id, isReviewed: false } }),
      prisma.category.count({ where: { userId: user.id } }),
    ])
    const dbLatency = Date.now() - dbStart

    const settings = await prisma.setting.findMany({ where: { userId: user.id } })
    const settingsMap: Record<string, string> = {}
    for (const s of settings) {
      settingsMap[s.code] = s.value || ""
    }

    const aiProviders: string[] = []
    if (settingsMap["openai_api_key"]) aiProviders.push("✅ OpenAI")
    if (settingsMap["google_api_key"]) aiProviders.push("✅ Google Gemini")
    if (settingsMap["mistral_api_key"]) aiProviders.push("✅ Mistral AI")
    if (aiProviders.length === 0) aiProviders.push("❌ Koi AI provider set nahi")

    const uptime = formatUptime(Date.now() - BOT_START_TIME)
    const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })

    let text = `🤖 <b>TaxHacker Bot — Status</b>\n\n`

    text += `<b>System:</b>\n`
    text += `🟢 Bot: <code>Online</code>\n`
    text += `🟢 Database: <code>Connected</code> (${dbLatency}ms)\n`
    text += `⏱ Uptime: <code>${uptime}</code>\n`
    text += `🕐 Server Time: <code>${now} IST</code>\n\n`

    text += `<b>Aapka Account:</b>\n`
    text += `📝 Transactions: <code>${txCount}</code>\n`
    text += `📁 Files: <code>${fileCount}</code>\n`
    text += `🏷 Categories: <code>${categoryCount}</code>\n`
    if (pendingCount > 0) {
      text += `⚠️ Pending Analysis: <code>${pendingCount}</code>\n`
    }

    text += `\n<b>AI Providers:</b>\n`
    for (const p of aiProviders) {
      text += `${p}\n`
    }

    if (aiProviders[0].startsWith("❌")) {
      text += `\n💡 /settings se API key set karein`
    }

    await bot.editMessageText(text, {
      chat_id: chatId,
      message_id: loadingMsg.message_id,
      parse_mode: "HTML",
    })
  } catch (error) {
    console.error("Error in /status:", error)
    await bot.editMessageText("⚠️ Status check karne mein error hua. DB connection check karein.", {
      chat_id: chatId,
      message_id: loadingMsg.message_id,
    })
  }
}
