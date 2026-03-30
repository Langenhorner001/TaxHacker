import TelegramBot, { Message } from "node-telegram-bot-api"
import { getOrCreateTelegramUser } from "../auth"
import { createFile, getFileById, updateFile } from "@/models/files"
import { createTransaction } from "@/models/transactions"
import { getSettings, getLLMSettings } from "@/models/settings"
import { getCategories } from "@/models/categories"
import { getProjects } from "@/models/projects"
import { getFields } from "@/models/fields"
import { buildLLMPrompt } from "@/ai/prompt"
import { fieldsToJsonSchema } from "@/ai/schema"
import { requestLLM } from "@/ai/providers/llmProvider"
import { loadFileAsBase64 } from "@/ai/attachments"
import { generateFilePreviews } from "@/lib/previews/generate"
import {
  unsortedFilePath,
  getUserUploadsDirectory,
  fullPathForFile,
  safePathJoin,
} from "@/lib/files"
import fs from "fs/promises"
import path from "path"
import { createWriteStream } from "fs"
import https from "https"
import http from "http"
import { v4 as uuidv4 } from "uuid"

function downloadFile(url: string, destPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith("https") ? https : http
    const file = createWriteStream(destPath)
    proto
      .get(url, (response) => {
        response.pipe(file)
        file.on("finish", () => {
          file.close()
          resolve()
        })
      })
      .on("error", (err) => {
        fs.unlink(destPath).catch(() => {})
        reject(err)
      })
  })
}

function escapeHtml(str: string | null | undefined): string {
  if (!str) return ""
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

export async function handleFileUpload(bot: TelegramBot, msg: Message, type: "photo" | "document") {
  const chatId = msg.chat.id

  try {
    const user = await getOrCreateTelegramUser(msg.from!.id, msg.from?.first_name || "User", msg.from?.username)

    let fileId: string
    let mimeType: string
    let originalFilename: string

    if (type === "photo") {
      const photos = msg.photo!
      const largest = photos[photos.length - 1]
      fileId = largest.file_id
      mimeType = "image/jpeg"
      originalFilename = `photo_${Date.now()}.jpg`
    } else {
      const doc = msg.document!
      fileId = doc.file_id
      mimeType = doc.mime_type || "application/octet-stream"
      originalFilename = doc.file_name || `file_${Date.now()}`
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"]
    if (!allowedTypes.includes(mimeType)) {
      await bot.sendMessage(chatId, "⚠️ Sirf images (JPG, PNG, WEBP) aur PDF files support hain.")
      return
    }

    await bot.sendMessage(chatId, "⏳ File download ho rahi hai...")

    const tgFile = await bot.getFile(fileId)
    const fileUrl = `https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${tgFile.file_path}`

    const fileUuid = uuidv4()
    const ext = path.extname(originalFilename) || (mimeType === "application/pdf" ? ".pdf" : ".jpg")
    const relPath = unsortedFilePath(fileUuid, `${fileUuid}${ext}`)
    const userDir = getUserUploadsDirectory(user)
    const fullPath = safePathJoin(userDir, relPath)

    await fs.mkdir(path.dirname(fullPath), { recursive: true })
    await downloadFile(fileUrl, fullPath)

    const fileStats = await fs.stat(fullPath)

    const dbFile = await createFile(user.id, {
      id: fileUuid,
      filename: originalFilename,
      path: relPath,
      mimetype: mimeType,
      metadata: { size: fileStats.size },
      isReviewed: false,
    })

    await bot.sendMessage(
      chatId,
      `✅ File upload ho gayi!\n\n📄 <b>${escapeHtml(originalFilename)}</b>\n\nAI se analyze karein?`,
      {
        parse_mode: "HTML",
        reply_markup: {
          inline_keyboard: [
            [{ text: "🤖 AI se Analyze Karein", callback_data: `analyze:${dbFile.id}` }],
            [{ text: "❌ Skip karein", callback_data: "cancel" }],
          ],
        },
      }
    )
  } catch (error) {
    console.error("Error handling file upload:", error)
    await bot.sendMessage(chatId, "⚠️ File upload karne mein error hua. Dobara try karein.")
  }
}

export async function handleAnalyzeFile(bot: TelegramBot, chatId: number, fileId: string) {
  try {
    const email = `telegram_${chatId}@taxhacker.bot`
    const { prisma } = await import("@/lib/db")
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      await bot.sendMessage(chatId, "⚠️ User nahi mila. /start karein.")
      return
    }

    const file = await getFileById(fileId, user.id)
    if (!file) {
      await bot.sendMessage(chatId, "⚠️ File nahi mili.")
      return
    }

    const settings = await getSettings(user.id)
    const llmSettings = getLLMSettings(settings)

    const hasProvider = llmSettings.providers.some((p) => p.apiKey)
    if (!hasProvider) {
      await bot.sendMessage(
        chatId,
        "⚠️ AI API key set nahi hai!\n\n/settings se OpenAI, Google, ya Mistral ki API key daalein."
      )
      return
    }

    await bot.sendMessage(chatId, "🤖 AI analyze kar raha hai... thodi der lagegi...")

    const fullPath = fullPathForFile(user, file)
    const { contentType, previews } = await generateFilePreviews(user, fullPath, file.mimetype)

    const attachments = await Promise.all(
      previews.slice(0, 4).map(async (previewPath) => ({
        filename: file.filename,
        contentType,
        base64: await loadFileAsBase64(previewPath),
      }))
    )

    const [fields, categories, projects] = await Promise.all([
      getFields(user.id),
      getCategories(user.id),
      getProjects(user.id),
    ])

    const promptTemplate = settings.prompt_analyse_new_file || ""
    const prompt = buildLLMPrompt(promptTemplate, fields, categories, projects)
    const schema = fieldsToJsonSchema(fields)

    const response = await requestLLM(llmSettings, { prompt, schema, attachments })

    if (response.error || !response.output) {
      await bot.sendMessage(
        chatId,
        `❌ AI error: ${escapeHtml(response.error || "Unknown error")}\n\n/settings se API key check karein.`,
        { parse_mode: "HTML" }
      )
      return
    }

    const result = response.output
    await updateFile(fileId, user.id, { cachedParseResult: result })

    const name = escapeHtml(result.name as string) || "Untitled"
    const total = result.total ? `${result.total} ${result.currencyCode || ""}` : "—"
    const date = (result.issuedAt as string) || "—"
    const merchant = escapeHtml(result.merchant as string) || "—"
    const category = (result.categoryCode as string) || "—"

    let text = `🤖 <b>AI Analysis Result</b>\n\n`
    text += `📝 Name: ${name}\n`
    text += `💵 Amount: <code>${escapeHtml(total)}</code>\n`
    text += `📅 Date: ${date}\n`
    text += `🏪 Merchant: ${merchant}\n`
    text += `🏷 Category: ${category}\n`

    if (result.items && Array.isArray(result.items) && result.items.length > 0) {
      text += `\n📦 <b>Items (${result.items.length}):</b>\n`
      const items = result.items as Record<string, string>[]
      items.slice(0, 5).forEach((item) => {
        text += `• ${escapeHtml(item.name) || "?"} — ${item.total || "?"} ${item.currencyCode || ""}\n`
      })
      if (result.items.length > 5) text += `...aur ${result.items.length - 5} items\n`
    }

    text += `\nTransaction save karein?`

    await bot.sendMessage(chatId, text, {
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [
          [{ text: "✅ Save Karein", callback_data: `confirm_save:${fileId}` }],
          [{ text: "❌ Discard Karein", callback_data: "cancel" }],
        ],
      },
    })
  } catch (error) {
    console.error("Error analyzing file:", error)
    await bot.sendMessage(chatId, "⚠️ Analysis mein error hua. API key aur connection check karein.")
  }
}

export async function handleConfirmSave(bot: TelegramBot, chatId: number, fileId: string) {
  try {
    const email = `telegram_${chatId}@taxhacker.bot`
    const { prisma } = await import("@/lib/db")
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      await bot.sendMessage(chatId, "⚠️ User nahi mila.")
      return
    }

    const file = await getFileById(fileId, user.id)
    if (!file || !file.cachedParseResult) {
      await bot.sendMessage(chatId, "⚠️ File ya analysis result nahi mila. Dobara analyze karein.")
      return
    }

    const result = file.cachedParseResult as Record<string, unknown>

    const totalCents = result.total ? Math.round(Number(result.total) * 100) : null
    const issuedAt = result.issuedAt ? new Date(result.issuedAt as string) : new Date()

    const tx = await createTransaction(user.id, {
      name: (result.name as string) || file.filename,
      description: result.description as string | undefined,
      merchant: result.merchant as string | undefined,
      total: totalCents,
      currencyCode: result.currencyCode as string | undefined,
      type: (result.type as string) || "expense",
      categoryCode: result.categoryCode as string | undefined,
      projectCode: result.projectCode as string | undefined,
      issuedAt,
      text: result.text as string | undefined,
      files: [fileId],
    })

    await updateFile(fileId, user.id, { isReviewed: true })

    const safeName = escapeHtml(tx.name || "Transaction")
    const amount = tx.total ? (tx.total / 100).toFixed(2) : "—"

    await bot.sendMessage(
      chatId,
      `✅ <b>Transaction save ho gaya!</b>\n\n📝 ${safeName}\n💵 ${amount} ${tx.currencyCode || ""}\n\n/transactions se dekhein.`,
      { parse_mode: "HTML" }
    )
  } catch (error) {
    console.error("Error saving transaction:", error)
    await bot.sendMessage(chatId, "⚠️ Save karne mein error hua.")
  }
}
