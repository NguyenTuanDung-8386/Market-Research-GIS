// Hook PostToolUse: ghi lại file mà Claude vừa sửa bằng công cụ Edit hoặc Write.
// Claude Code gửi thông tin qua stdin dạng JSON. Lỗi ghi log không được chặn việc sửa file.
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const log = join(root, 'docs/process/current-module.md')

try {
  const { tool_input: input } = JSON.parse(readFileSync(0, 'utf8'))
  const file = relative(root, resolve(root, input.file_path))
  const outside = !file || file.startsWith('..') || isAbsolute(file)
  if (!outside) {
    // Giờ địa phương, dạng 2026-01-31 08:05:09
    const time = new Date().toLocaleString('sv-SE')
    mkdirSync(dirname(log), { recursive: true })
    appendFileSync(log, `[${time}] Edited ${file.replaceAll('\\', '/')}\n`)
  }
} catch (error) {
  console.error('log-edit:', error.message)
}
