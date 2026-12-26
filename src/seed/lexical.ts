// Build Lexical rich text from simple lines: "## " heading, "> " quote, else paragraph.
const text = (t: string) => ({
  type: 'text',
  text: t,
  format: 0,
  style: '',
  mode: 'normal',
  detail: 0,
  version: 1,
})

function inline(t: string) {
  // **bold** spans
  const parts = t.split(/(\*\*[^*]+\*\*)/g).filter(Boolean)
  return parts.map((p) => (p.startsWith('**') ? { ...text(p.slice(2, -2)), format: 1 } : text(p)))
}

export function toLexical(lines: string[]) {
  const children = lines.map((l) => {
    if (l.startsWith('## '))
      return {
        type: 'heading',
        tag: 'h2',
        children: inline(l.slice(3)),
        direction: 'ltr',
        format: '',
        indent: 0,
        version: 1,
      }
    if (l.startsWith('> '))
      return {
        type: 'quote',
        children: inline(l.slice(2)),
        direction: 'ltr',
        format: '',
        indent: 0,
        version: 1,
      }
    return {
      type: 'paragraph',
      children: inline(l),
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
      textFormat: 0,
      textStyle: '',
    }
  })
  return {
    root: { type: 'root', children, direction: 'ltr', format: '', indent: 0, version: 1 },
  } as never
}
