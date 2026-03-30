import TelegramBot from "node-telegram-bot-api"
import { handleStart, handleHelp } from "./handlers/start"
import { handleListTransactions, handleTransactionDetail } from "./handlers/transactions"
import { handleFileUpload, handleAnalyzeFile, handleConfirmSave } from "./handlers/files"
import { handleStats } from "./handlers/stats"
import { handleSettings, handleSetApiKey } from "./handlers/settings"
import { handleCategories } from "./handlers/categories"
import { handleStatus, handlePing } from "./handlers/status"
import { getUserState, clearUserState } from "./state"

const token = process.env.TELEGRAM_BOT_TOKEN
if (!token) {
  throw new Error("TELEGRAM_BOT_TOKEN environment variable is required")
}

export const bot = new TelegramBot(token, { polling: true })

bot.onText(/\/start/, (msg) => handleStart(bot, msg))
bot.onText(/\/help/, (msg) => handleHelp(bot, msg))
bot.onText(/\/transactions/, (msg) => handleListTransactions(bot, msg))
bot.onText(/\/stats/, (msg) => handleStats(bot, msg))
bot.onText(/\/categories/, (msg) => handleCategories(bot, msg))
bot.onText(/\/settings/, (msg) => handleSettings(bot, msg.chat.id))
bot.onText(/\/status/, (msg) => handleStatus(bot, msg))
bot.onText(/\/ping/, (msg) => handlePing(bot, msg))
bot.onText(/\/cancel/, async (msg) => {
  clearUserState(msg.chat.id)
  await bot.sendMessage(msg.chat.id, "❌ Action cancel ho gaya. /help se commands dekh sakte hain.")
})

bot.on("photo", (msg) => handleFileUpload(bot, msg, "photo"))
bot.on("document", (msg) => handleFileUpload(bot, msg, "document"))

bot.on("callback_query", async (query) => {
  if (!query.message || !query.data) return

  const chatId = query.message.chat.id
  const data = query.data

  await bot.answerCallbackQuery(query.id)

  if (data.startsWith("tx_detail:")) {
    const txId = data.replace("tx_detail:", "")
    await handleTransactionDetail(bot, chatId, txId)
  } else if (data.startsWith("analyze:")) {
    const fileId = data.replace("analyze:", "")
    await handleAnalyzeFile(bot, chatId, fileId)
  } else if (data.startsWith("confirm_save:")) {
    const fileId = data.replace("confirm_save:", "")
    await handleConfirmSave(bot, chatId, fileId)
  } else if (data.startsWith("tx_page:")) {
    const page = parseInt(data.replace("tx_page:", ""))
    await handleListTransactions(bot, query.message, page)
  } else if (data.startsWith("set_api:")) {
    const provider = data.replace("set_api:", "")
    await handleSetApiKey(bot, chatId, provider)
  } else if (data === "cancel") {
    clearUserState(chatId)
    await bot.sendMessage(chatId, "❌ Cancelled.")
  }
})

bot.on("text", async (msg) => {
  if (!msg.text || msg.text.startsWith("/")) return

  const chatId = msg.chat.id
  const state = getUserState(chatId)

  if (state?.action === "awaiting_api_key") {
    await handleSetApiKey(bot, chatId, state.data?.provider, msg.text)
    return
  }
})

bot.on("polling_error", (error) => {
  console.error("Telegram polling error:", error)
})

console.log("🤖 TaxHacker Telegram Bot started!")
