import TelegramBot from "node-telegram-bot-api"
import { getSettings, updateSettings } from "@/models/settings"
import { clearUserState, setUserState } from "../state"
import { prisma } from "@/lib/db"

const PROVIDERS = [
  { key: "openai", label: "OpenAI", modelKey: "openai_model_name", apiKeyCode: "openai_api_key", defaultModel: "gpt-4o-mini" },
  { key: "google", label: "Google Gemini", modelKey: "google_model_name", apiKeyCode: "google_api_key", defaultModel: "gemini-2.5-flash" },
  { key: "mistral", label: "Mistral AI", modelKey: "mistral_model_name", apiKeyCode: "mistral_api_key", defaultModel: "mistral-medium-latest" },
]

export async function handleSettings(bot: TelegramBot, chatId: number) {
  try {
    const email = `telegram_${chatId}@taxhacker.bot`
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      await bot.sendMessage(chatId, "⚠️ Pehle /start karein.")
      return
    }

    const settings = await getSettings(user.id)

    let text = `⚙️ <b>Settings — AI Providers</b>\n\nAI ke liye API key set karein. Ek bhi set hona kaafi hai.\n\n`

    for (const provider of PROVIDERS) {
      const hasKey = settings[provider.apiKeyCode] && settings[provider.apiKeyCode] !== ""
      const status = hasKey ? "✅ Set hai" : "❌ Set nahi"
      text += `<b>${provider.label}:</b> ${status}\n`
    }

    text += `\nKaunsa set karein?`

    const buttons = PROVIDERS.map((p) => [{ text: `🔑 ${p.label}`, callback_data: `set_api:${p.key}` }])

    await bot.sendMessage(chatId, text, {
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: buttons },
    })
  } catch (error) {
    console.error("Error in /settings:", error)
    await bot.sendMessage(chatId, "⚠️ Settings load karne mein error hua.")
  }
}

export async function handleSetApiKey(bot: TelegramBot, chatId: number, provider: string, apiKey?: string) {
  try {
    const email = `telegram_${chatId}@taxhacker.bot`
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      await bot.sendMessage(chatId, "⚠️ Pehle /start karein.")
      return
    }

    const providerInfo = PROVIDERS.find((p) => p.key === provider)
    if (!providerInfo) {
      await bot.sendMessage(chatId, "⚠️ Invalid provider.")
      return
    }

    if (!apiKey) {
      setUserState(chatId, { action: "awaiting_api_key", data: { provider } })
      await bot.sendMessage(
        chatId,
        `🔑 <b>${providerInfo.label} API Key</b>\n\nApni API key bhejein.\n\n⚠️ Note: Key seedha message mein bhejein. /cancel se cancel kar sakte hain.`,
        { parse_mode: "HTML" }
      )
      return
    }

    if (apiKey.length < 10) {
      await bot.sendMessage(chatId, "⚠️ API key bahut chhoti lagti hai. Dobara try karein.")
      return
    }

    await updateSettings(user.id, providerInfo.apiKeyCode, apiKey)

    const currentSettings = await getSettings(user.id)
    if (!currentSettings[providerInfo.modelKey]) {
      await updateSettings(user.id, providerInfo.modelKey, providerInfo.defaultModel)
    }

    clearUserState(chatId)
    await bot.sendMessage(
      chatId,
      `✅ <b>${providerInfo.label}</b> ki API key save ho gayi!\n\nAb aap receipts upload karke AI analysis use kar sakte hain.`,
      { parse_mode: "HTML" }
    )
  } catch (error) {
    console.error("Error setting API key:", error)
    clearUserState(chatId)
    await bot.sendMessage(chatId, "⚠️ API key save karne mein error hua.")
  }
}
