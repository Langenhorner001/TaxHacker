import TelegramBot, { Message } from "node-telegram-bot-api"
import { getOrCreateTelegramUser } from "../auth"
import { getTransactions, getTransactionById } from "@/models/transactions"
import { Transaction } from "@/prisma/client"

const PAGE_SIZE = 10

function formatAmount(tx: Transaction): string {
  if (!tx.total) return "—"
  const amount = (tx.total / 100).toFixed(2)
  const currency = tx.currencyCode || ""
  return `${amount} ${currency}`
}

function formatDate(tx: Transaction): string {
  if (!tx.issuedAt) return "—"
  return new Date(tx.issuedAt).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function txTypeEmoji(type: string | null | undefined): string {
  return type === "income" ? "💰" : "💸"
}

function escapeHtml(str: string | null | undefined): string {
  if (!str) return ""
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

export async function handleListTransactions(bot: TelegramBot, msg: Message, page = 0) {
  const chatId = msg.chat.id

  try {
    const user = await getOrCreateTelegramUser(msg.from!.id, msg.from?.first_name || "User", msg.from?.username)

    const { transactions, total } = await getTransactions(
      user.id,
      {},
      { limit: PAGE_SIZE, offset: page * PAGE_SIZE }
    )

    if (transactions.length === 0) {
      await bot.sendMessage(chatId, "📭 Koi transaction nahi mila. Pehle koi receipt upload karein.")
      return
    }

    const totalPages = Math.ceil(total / PAGE_SIZE)
    const text =
      `📋 <b>Transactions</b> (${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, total)} of ${total})\n\n` +
      `Neeche kisi transaction par click karein detail dekhne ke liye:`

    const buttons = transactions.map((tx) => [
      {
        text: `${txTypeEmoji(tx.type)} ${tx.name || "Untitled"} — ${formatAmount(tx)} (${formatDate(tx)})`,
        callback_data: `tx_detail:${tx.id}`,
      },
    ])

    const navButtons = []
    if (page > 0) navButtons.push({ text: "⬅️ Pehle", callback_data: `tx_page:${page - 1}` })
    if (page < totalPages - 1) navButtons.push({ text: "Agle ➡️", callback_data: `tx_page:${page + 1}` })
    if (navButtons.length > 0) buttons.push(navButtons)

    await bot.sendMessage(chatId, text, {
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: buttons },
    })
  } catch (error) {
    console.error("Error listing transactions:", error)
    await bot.sendMessage(chatId, "⚠️ Transactions load karne mein error hua.")
  }
}

export async function handleTransactionDetail(bot: TelegramBot, chatId: number, txId: string) {
  try {
    const email = `telegram_${chatId}@taxhacker.bot`
    const { prisma } = await import("@/lib/db")
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      await bot.sendMessage(chatId, "⚠️ User nahi mila. /start karein.")
      return
    }

    const tx = await getTransactionById(txId, user.id)
    if (!tx) {
      await bot.sendMessage(chatId, "⚠️ Transaction nahi mila.")
      return
    }

    const typeLabel = tx.type === "income" ? "💰 Income" : "💸 Expense"
    const amount = tx.total ? `${(tx.total / 100).toFixed(2)} ${tx.currencyCode || ""}` : "—"
    const date = tx.issuedAt ? new Date(tx.issuedAt).toLocaleDateString("en-GB") : "—"

    let text = `<b>${escapeHtml(tx.name) || "Untitled Transaction"}</b>\n\n`
    text += `${typeLabel}\n`
    text += `💵 Amount: <code>${amount}</code>\n`
    text += `📅 Date: ${date}\n`
    if (tx.merchant) text += `🏪 Merchant: ${escapeHtml(tx.merchant)}\n`
    if (tx.categoryCode) text += `🏷 Category: ${tx.categoryCode}\n`
    if (tx.projectCode) text += `📁 Project: ${tx.projectCode}\n`
    if (tx.description) text += `📝 Description: ${escapeHtml(tx.description)}\n`
    if (tx.note) text += `🗒 Note: ${escapeHtml(tx.note)}\n`

    await bot.sendMessage(chatId, text, { parse_mode: "HTML" })
  } catch (error) {
    console.error("Error showing transaction detail:", error)
    await bot.sendMessage(chatId, "⚠️ Detail load karne mein error hua.")
  }
}
