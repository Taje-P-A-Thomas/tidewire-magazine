// Flatten Lexical rich text JSON to plain text (for read time and search snippets).
type Node = { text?: string; children?: Node[] }

export function lexicalToPlain(value: unknown): string {
  const root = (value as { root?: Node } | undefined)?.root
  if (!root) return ''
  const out: string[] = []
  const walk = (n: Node) => {
    if (typeof n.text === 'string') out.push(n.text)
    n.children?.forEach(walk)
    if (n.children) out.push(' ')
  }
  walk(root)
  return out.join('').replace(/\s+/g, ' ').trim()
}

// Reading time at about 200 words a minute, rounded up.
export const readMinutesFor = (words: number) => Math.max(1, Math.ceil(words / 200))
