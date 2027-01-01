type ExportFormat = 'json' | 'html' | 'txt'
type MessageRecord = {
  id?: string
  channel_id?: string
  channelId?: string
  author_id?: string
  authorId?: string
  author?: { id?: string; username?: string; globalName?: string; discriminator?: string }
  content?: string
  timestamp?: string | number | Date
  editedTimestamp?: string | number | Date | null
  attachments?: unknown[] | { toArray?: () => unknown[] }
}

function asArray(value: any): any[] {
  if (Array.isArray(value)) return value
  if (value && typeof value.toArray === 'function') return value.toArray()
  if (value && typeof value[Symbol.iterator] === 'function') return [...value]
  return []
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]!)
}

function safeDate(value: unknown): string {
  if (value == null) return ''
  const date = value instanceof Date ? value : new Date(value as any)
  return Number.isNaN(date.getTime()) ? String(value) : date.toISOString()
}

function normalizeMessage(message: MessageRecord) {
  const author = message.author ?? {}
  const attachments = asArray(message.attachments).map((item: any) => ({
    id: item?.id == null ? null : String(item.id),
    filename: item?.filename ?? item?.name ?? null,
    url: item?.url ?? item?.proxy_url ?? null,
    contentType: item?.content_type ?? item?.contentType ?? null,
    size: item?.size ?? null,
  }))

  return {
    id: message.id == null ? null : String(message.id),
    author: {
      id: message.authorId ?? message.author_id ?? author.id ?? null,
      username: author.globalName ?? author.username ?? 'Unknown user',
    },
    timestamp: safeDate(message.timestamp),
    editedTimestamp: safeDate(message.editedTimestamp),
    content: String(message.content ?? ''),
    attachments,
  }
}

function makeHtml(title: string, messages: ReturnType<typeof normalizeMessage>[]): string {
  const rows = messages.map(message => `
    <article class="message">
      <header><strong>${escapeHtml(message.author.username)}</strong><time>${escapeHtml(message.timestamp)}</time></header>
      <p>${escapeHtml(message.content).replace(/\n/g, '<br>')}</p>
      ${message.attachments.map(file => file.url
        ? `<p class="attachment">Attachment: <a href="${escapeHtml(file.url)}">${escapeHtml(file.filename ?? file.url)}</a></p>`
        : '').join('')}
    </article>`).join('\n')

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
:root{color-scheme:dark light;font:16px/1.5 system-ui,sans-serif}
body{max-width:900px;margin:0 auto;padding:20px;background:#111827;color:#e5e7eb}
h1{font-size:1.35rem}.message{padding:14px 0;border-bottom:1px solid #374151}
header{display:flex;gap:12px;flex-wrap:wrap;align-items:baseline}
time,.attachment{color:#9ca3af;font-size:.85rem}p{white-space:pre-wrap;overflow-wrap:anywhere}
a{color:#60a5fa}
</style></head><body><h1>${escapeHtml(title)}</h1><p>${messages.length} messages exported</p>${rows}</body></html>`
}

function makeText(title: string, messages: ReturnType<typeof normalizeMessage>[]): string {
  return [title, '='.repeat(Math.min(title.length, 72)), '',
    ...messages.map(message => [
      `[${message.timestamp || 'unknown time'}] ${message.author.username}`,
      message.content,
      ...message.attachments.map(file => file.url ? `Attachment: ${file.url}` : ''),
      '',
    ].filter(Boolean).join('\n')),
  ].join('\n')
}

export default plugin({
  SettingsComponent({ api }: { api: any }) {
    const React = api.unscoped.react.React
    const Native = api.unscoped.react.ReactNative
    const { View, Text, Pressable, ScrollView, ActivityIndicator } = Native
    const [includeEveryone, setIncludeEveryone] = React.useState(false)
    const [status, setStatus] = React.useState('Open a channel or DM, then export its currently loaded messages.')
    const [busy, setBusy] = React.useState(false)

    const styles = {
      page: { flex: 1, padding: 16, gap: 12 },
      title: { fontSize: 22, fontWeight: '700', color: '#fff' },
      description: { fontSize: 14, lineHeight: 20, color: '#b8bec9' },
      card: { padding: 14, borderRadius: 12, backgroundColor: '#242832', gap: 10 },
      button: { minHeight: 46, borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center', backgroundColor: '#5865f2' },
      secondary: { backgroundColor: '#3a3f4b' },
      buttonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
      status: { color: '#cbd5e1', fontSize: 13, lineHeight: 19 },
      warning: { color: '#fbbf24', fontSize: 12, lineHeight: 18 },
      row: { flexDirection: 'row', gap: 8 },
    } as const

    const getSnapshot = () => {
      const stores = api.unscoped.discord.flux.Stores
      const selected = stores.SelectedChannelStore?.getChannelId?.()
      if (!selected) throw new Error('No open channel found. Open a server channel or DM first.')

      const currentUser = stores.UserStore?.getCurrentUser?.()
      const currentUserId = currentUser?.id
      const channel = stores.ChannelStore?.getChannel?.(selected)
      const guildId = channel?.guild_id ?? channel?.guildId ?? null
      const guild = guildId ? stores.GuildStore?.getGuild?.(guildId) : null
      const collection = stores.MessageStore?.getMessages?.(selected)
      if (!collection) throw new Error('The open conversation has no loaded message collection.')

      const rawMessages = asArray(collection)
      const filtered = includeEveryone
        ? rawMessages
        : rawMessages.filter((message: MessageRecord) =>
            String(message.authorId ?? message.author_id ?? message.author?.id ?? '') === String(currentUserId ?? ''),
          )

      const messages = filtered.map(normalizeMessage).sort((a, b) =>
        (a.timestamp || '').localeCompare(b.timestamp || ''),
      )

      return {
        channelId: String(selected),
        channelName: channel?.name ?? (guildId ? 'unknown-channel' : 'Direct Message'),
        guildId: guildId ? String(guildId) : null,
        guildName: guild?.name ?? null,
        currentUserId: currentUserId ?? null,
        filter: includeEveryone ? 'all-loaded-messages' : 'current-user-only',
        messages,
      }
    }

    const exportFile = async (format: ExportFormat) => {
      if (busy) return
      setBusy(true)
      setStatus('Preparing export…')
      try {
        const snapshot = getSnapshot()
        if (!snapshot.messages.length) {
          setStatus(includeEveryone
            ? 'No messages are currently loaded in this conversation.'
            : 'No messages from your account are currently loaded in this conversation.')
          return
        }

        const title = snapshot.guildName
          ? `${snapshot.guildName} — #${snapshot.channelName}`
          : snapshot.channelName
        const baseName = `chat-export-${snapshot.channelId}-${new Date().toISOString().replace(/[:.]/g, '-')}`
        const content = format === 'json'
          ? JSON.stringify({ exportedAt: new Date().toISOString(), conversation: snapshot }, null, 2)
          : format === 'html'
            ? makeHtml(title, snapshot.messages)
            : makeText(title, snapshot.messages)
        const FileModule = api.unscoped.discord.native.FileModule
        const fileName = `${baseName}.${format}`
        await FileModule.writeFile('documents', fileName, content, 'utf8')
        setStatus(`Saved ${snapshot.messages.length} messages to Documents/${fileName}`)
      } catch (error) {
        setStatus(error instanceof Error ? error.message : 'Export failed. Check Valenced debug logs.')
      } finally {
        setBusy(false)
      }
    }

    const action = (label: string, onPress: () => void, secondary = false) =>
      React.createElement(Pressable, {
        onPress, disabled: busy,
        style: [styles.button, secondary ? styles.secondary : null, { opacity: busy ? 0.6 : 1 }],
        accessibilityRole: 'button',
        accessibilityLabel: label,
      }, React.createElement(Text, { style: styles.buttonText }, label))

    return React.createElement(ScrollView, { contentContainerStyle: styles.page },
      React.createElement(Text, { style: styles.title }, 'Chat Exporter'),
      React.createElement(Text, { style: styles.description },
        'Export the conversation you currently have open. Switch channels in Discord to choose a different conversation.'),
      React.createElement(View, { style: styles.card },
        React.createElement(Text, { style: styles.buttonText }, 'Message selection'),
        action(includeEveryone ? '✓ All currently loaded messages' : 'Only my messages', () => setIncludeEveryone(false), !includeEveryone),
        action(includeEveryone ? 'All currently loaded messages' : 'Include everyone (loaded only)', () => setIncludeEveryone(true), includeEveryone),
        React.createElement(Text, { style: styles.warning },
          'All-messages mode includes only messages already loaded in this open conversation. It does not fetch history or scan other channels.'),
      ),
      React.createElement(View, { style: styles.card },
        React.createElement(Text, { style: styles.buttonText }, 'Export format'),
        React.createElement(View, { style: styles.row },
          React.createElement(View, { style: { flex: 1 } }, action('JSON', () => exportFile('json'))),
          React.createElement(View, { style: { flex: 1 } }, action('HTML', () => exportFile('html'))),
        ),
        action('Plain text (TXT)', () => exportFile('txt'), true),
        busy ? React.createElement(ActivityIndicator, { color: '#a5b4fc' }) : null,
      ),
      React.createElement(View, { style: styles.card },
        React.createElement(Text, { style: styles.status }, status),
      ),
      React.createElement(Text, { style: styles.warning },
        'Privacy: exports stay on your device. Attachment links are included as URLs; files are not downloaded. Never share an archive containing other people’s messages without considering their privacy.'),
    )
  },

  start({ logger }: { logger: any }) {
    logger?.log?.('Chat Exporter loaded. Exports are manual and limited to the currently open conversation.')
  },
})
