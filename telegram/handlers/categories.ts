import TelegramBot, { Message } from "node-telegram-bot-api"
import { getOrCreateTelegramUser } from "../auth"
import { getCategories } from "@/models/categories"
import { getProjects } from "@/models/projects"

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

export async function handleCategories(bot: TelegramBot, msg: Message) {
  const chatId = msg.chat.id

  try {
    const user = await getOrCreateTelegramUser(msg.from!.id, msg.from?.first_name || "User", msg.from?.username)

    const [categories, projects] = await Promise.all([getCategories(user.id), getProjects(user.id)])

    let text = `🏷 <b>Categories (${categories.length}):</b>\n\n`
    for (const cat of categories) {
      text += `• <b>${escapeHtml(cat.name)}</b> (<code>${cat.code}</code>)\n`
    }

    text += `\n📁 <b>Projects (${projects.length}):</b>\n\n`
    for (const proj of projects) {
      text += `• <b>${escapeHtml(proj.name)}</b> (<code>${proj.code}</code>)\n`
    }

    await bot.sendMessage(chatId, text, { parse_mode: "HTML" })
  } catch (error) {
    console.error("Error in /categories:", error)
    await bot.sendMessage(chatId, "⚠️ Categories load karne mein error hua.")
  }
}
