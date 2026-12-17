import cData from './c_completion.json'

let registered = false

function wordRange (model, position) {
  const word = model.getWordUntilPosition(position)
  return {
    startLineNumber: position.lineNumber,
    endLineNumber: position.lineNumber,
    startColumn: word.startColumn,
    endColumn: word.endColumn
  }
}

function kindOf (monaco, k) {
  const K = monaco.languages.CompletionItemKind
  if (k === 'type' || k === 'class') return K.Class
  if (k === 'function') return K.Function
  if (k === 'keyword') return K.Keyword
  if (k === 'constant') return K.Constant
  return K.Variable
}

function makeItem (monaco, name, entry, range, prefix) {
  const item = {
    label: name,
    kind: kindOf(monaco, entry.kind || 'function'),
    insertText: name,
    range,
    sortText: (prefix && name.toLowerCase() === prefix.toLowerCase() ? '0' : '1') + name.toLowerCase()
  }
  if (entry.sig) item.detail = entry.sig
  else if (entry.header) item.detail = 'from <' + entry.header + '>'
  if (entry.doc) item.documentation = entry.doc
  return item
}

function filterEntries (monaco, entries, prefix, range, limit) {
  const low = (prefix || '').toLowerCase()
  const out = []
  for (const name of Object.keys(entries || {})) {
    if (low && !name.toLowerCase().startsWith(low)) continue
    out.push(makeItem(monaco, name, entries[name], range, prefix))
  }
  out.sort((a, b) => a.sortText.localeCompare(b.sortText))
  return out.slice(0, limit || 100)
}

function provideCompletion (monaco, model, position) {
  const word = model.getWordUntilPosition(position)
  const prefix = word.word || ''
  const range = wordRange(model, position)
  const line = model.getLineContent(position.lineNumber)
  const beforeCursor = line.slice(0, position.column - 1)

  // #include <...>
  const inc = beforeCursor.match(/^\s*#\s*include\s*([<"])([A-Za-z0-9_./]*)$/)
  if (inc) {
    const typed = inc[2]
    const suggestions = []
    cData.headers.forEach(h => {
      if (typed && !h.startsWith(typed)) return
      suggestions.push({
        label: h,
        kind: monaco.languages.CompletionItemKind.File,
        insertText: h,
        range: {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: position.column - typed.length,
          endColumn: position.column
        },
        sortText: '0' + h
      })
    })
    return { suggestions: suggestions.slice(0, 80) }
  }

  if (!prefix) return { suggestions: [] }
  const suggestions = filterEntries(monaco, cData.globals, prefix, range, 80)
  const low = prefix.toLowerCase()
  cData.keywords.forEach(k => {
    if (!k.toLowerCase().startsWith(low)) return
    suggestions.push({
      label: k,
      kind: monaco.languages.CompletionItemKind.Keyword,
      insertText: k,
      range,
      sortText: '3' + k.toLowerCase()
    })
  })
  suggestions.sort((a, b) => (a.sortText || '').localeCompare(b.sortText || ''))
  return { suggestions: suggestions.slice(0, 100) }
}

function splitTopLevel (s) {
  const parts = []
  let cur = '', depth = 0, quote = null
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (quote) {
      cur += ch
      if (ch === quote && s[i - 1] !== '\\') quote = null
      continue
    }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue }
    if ('([{'.indexOf(ch) !== -1) depth++
    else if (')]}'.indexOf(ch) !== -1 && depth > 0) depth--
    if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; continue }
    cur += ch
  }
  if (cur.trim()) parts.push(cur)
  return parts
}

function parseParams (sig) {
  const clean = String(sig || '').replace(/\[([^\]]*)\]/g, '$1')
  const open = clean.indexOf('(')
  const close = clean.lastIndexOf(')')
  if (open === -1 || close <= open) return []
  return splitTopLevel(clean.slice(open + 1, close)).map(p => p.trim()).filter(Boolean)
}

function analyzeText (text) {
  const stack = []
  let quote = null
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quote) {
      if (ch === quote && text[i - 1] !== '\\') quote = null
      continue
    }
    if (ch === '"' || ch === "'") { quote = ch; continue }
    if (ch === '(' || ch === '[' || ch === '{') stack.push({ ch: ch, idx: i })
    else if (ch === ')' || ch === ']' || ch === '}') {
      const want = ch === ')' ? '(' : ch === ']' ? '[' : '{'
      if (stack.length && stack[stack.length - 1].ch === want) stack.pop()
    }
  }
  return stack
}

function activeParamIndex (text, openIdx) {
  let depth = 0, quote = null, idx = 0
  for (let i = openIdx + 1; i < text.length; i++) {
    const ch = text[i]
    if (quote) {
      if (ch === quote && text[i - 1] !== '\\') quote = null
      continue
    }
    if (ch === '"' || ch === "'") { quote = ch; continue }
    if (ch === '(' || ch === '[' || ch === '{') depth++
    else if (ch === ')' || ch === ']' || ch === '}') { if (depth > 0) depth-- }
    else if (ch === ',' && depth === 0) idx++
  }
  return idx
}

function extractCallee (before) {
  const m = before.match(/([A-Za-z_]\w*)\s*$/)
  return m ? m[1] : null
}

function provideSignatureHelp (monaco, model, position) {
  const text = model.getValueInRange({
    startLineNumber: 1, startColumn: 1,
    endLineNumber: position.lineNumber, endColumn: position.column
  })
  const stack = analyzeText(text)
  if (!stack.length) return null
  const top = stack[stack.length - 1]
  if (top.ch !== '(') return null
  const callee = extractCallee(text.slice(0, top.idx))
  if (!callee || callee === 'if' || callee === 'for' || callee === 'while' || callee === 'switch') return null
  const entry = cData.globals[callee]
  if (!entry || !entry.sig) return null
  const params = parseParams(entry.sig)
  const active = Math.min(activeParamIndex(text, top.idx), Math.max(0, params.length - 1))
  return {
    value: {
      signatures: [{
        label: entry.sig,
        parameters: params.map(p => ({ label: p })),
        documentation: entry.doc || ''
      }],
      activeSignature: 0,
      activeParameter: active
    },
    dispose () {}
  }
}

function provideHover (monaco, model, position) {
  const w = model.getWordAtPosition(position)
  if (!w) return null
  const entry = cData.globals[w.word]
  if (!entry) return null
  const sig = entry.sig || w.word
  const md = '```c\n' + sig + '\n```' + (entry.doc ? '\n\n' + entry.doc : '')
  return {
    contents: [{ value: md }],
    range: {
      startLineNumber: position.lineNumber, endLineNumber: position.lineNumber,
      startColumn: w.startColumn, endColumn: w.endColumn
    }
  }
}

export function registerCIntellisense (monaco) {
  if (registered || !monaco || !monaco.languages) return
  registered = true
  monaco.languages.registerCompletionItemProvider('c', {
    triggerCharacters: ['<', ' '],
    provideCompletionItems: (model, position) => provideCompletion(monaco, model, position)
  })
  monaco.languages.registerSignatureHelpProvider('c', {
    signatureHelpTriggerCharacters: ['(', ','],
    provideSignatureHelp: (model, position) => provideSignatureHelp(monaco, model, position)
  })
  monaco.languages.registerHoverProvider('c', {
    provideHover: (model, position) => provideHover(monaco, model, position)
  })
}
