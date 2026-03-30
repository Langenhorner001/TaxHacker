import TelegramBot, { Message } from "node-telegram-bot-api"
import { getOrCreateTelegramUser } from "../auth"

export async function handleStart(bot: TelegramBot, msg: Message) {
  const chatId = msg.chat.id
  const firstName = msg.from?.first_name || "User"
  const username = msg.from?.username

  try {
    const user = await getOrCreateTelegramUser(msg.from!.id, firstName, username)

    const displayName = user.name.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

    const welcomeText =
      `👋 <b>TaxHacker Bot mein aapka swagat hai!</b>\n\n` +
      `Namaste ${displayName}! Main aapka personal AI accountant hoon.\n\n` +
      `<b>Kya kar sakte hain:</b>\n` +
      `📷 Receipt ya invoice ki photo bhejo — AI se parse karunga\n` +
      `📋 /transactions — transactions dekhein\n` +
      `📊 /stats — kharch ka summary dekhein\n` +
      `🏷 /categories — categories dekhein\n` +
      `⚙️ /settings — AI API keys set karein\n` +
      `❓ /help — commands ki poori list\n\n` +
      `<b>Shuru karne ke liye:</b>\n` +
      `Koi bhi receipt ya invoice ki photo bhejein, ya /help type karein.`

    await bot.sendMessage(chatId, welcomeText, { parse_mode: "HTML" })
  } catch (error) {
    console.error("Error in /start:", error)
    await bot.sendMessage(chatId, "⚠️ Kuch error hua. Dobara try karein.")
  }
}

export async function handleHelp(bot: TelegramBot, msg: Message) {
  const chatId = msg.chat.id

  const helpText =
    `📖 <b>TaxHacker Bot — Saare Commands</b>\n\n` +

    `<b>📊 Finance &amp; Transactions:</b>\n` +
    `/transactions — last 10 transactions dekhein\n` +
    `/stats — is mahine ka income/expense summary\n\n` +

    `<b>📁 Receipt Upload:</b>\n` +
    `📷 Photo bhejein — receipt ya bill scan karein\n` +
    `📄 PDF bhejein — invoice parse karein\n\n` +

    `<b>⚙️ Settings &amp; Account:</b>\n` +
    `/settings — AI provider API keys set karein\n` +
    `/categories — categories aur projects ki list\n\n` +

    `<b>🔧 System:</b>\n` +
    `/status — bot aur account ka poora status\n` +
    `/ping — bot response time check karein\n\n` +

    `<b>🛠 Controls:</b>\n` +
    `/cancel — koi bhi action cancel karein\n` +
    `/help — yeh message dobara dekhein\n` +
    `/start — welcome screen\n\n` +

    `💡 <b>Tip:</b> Seedha koi bhi photo ya PDF bhejein — AI automatically parse karega aur transaction save karega!`

  await bot.sendMessage(chatId, helpText, { parse_mode: "HTML" })
}
