import pyData from './python_completion.json'

const PY_TYPE_NAMES = ['str', 'list', 'dict', 'set', 'frozenset', 'tuple', 'int', 'float', 'bytes', 'bytearray', 'range', 'Counter', 'deque', 'defaultdict', 'datetime', 'timedelta']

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
  if (k === 'class') return K.Class
  if (k === 'function') return K.Function
  if (k === 'module') return K.Module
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
  if (entry.sig) item.detail = name + entry.sig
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
  return out.slice(0, limit || 80)
}

function parseImports (text) {
  const aliases = {}
  const imported = {}
  const lines = text.split('\n')
  for (const raw of lines) {
    let line = raw.replace(/#.*$/, '').trim()
    if (!line) continue
    let m = line.match(/^import\s+(.+)$/)
    if (m) {
      m[1].split(',').forEach(part => {
        const mm = part.trim().match(/^([A-Za-z_][\w.]*)(?:\s+as\s+([A-Za-z_]\w*))?$/)
        if (mm) aliases[mm[2] || mm[1]] = mm[1]
      })
      continue
    }
    m = line.match(/^from\s+([A-Za-z_][\w.]*)\s+import\s+(.+)$/)
    if (m) {
      const mod = m[1]
      m[2].replace(/[()]/g, '').split(',').forEach(part => {
        const mm = part.trim().match(/^([A-Za-z_]\w*)(?:\s+as\s+([A-Za-z_]\w*))?$/)
        if (!mm) return
        const name = mm[1]
        const local = mm[2] || name
        const modEntries = pyData.modules[mod]
        if (modEntries && modEntries[name]) {
          imported[local] = modEntries[name]
        } else {
          imported[local] = { kind: 'module', doc: '来自 ' + mod }
        }
      })
    }
  }
  return { aliases, imported }
}

function inferVarTypes (text) {
  const map = {}
  const re = /(?:^|[;\n])\s*([A-Za-z_]\w*)\s*=\s*([^\n;#]+)/g
  let m
  while ((m = re.exec(text))) {
    const name = m[1]
    const rhs = m[2].trim()
    let t = null
    if (/^(?:[rbfuRBFU]{0,2})('''|"""|'|")/.test(rhs)) t = 'str'
    else if (/^\[/.test(rhs)) t = 'list'
    else if (/^\{/.test(rhs)) t = (rhs === '{}' || rhs.indexOf(':') !== -1) ? 'dict' : 'set'
    else if (/^(str|input|chr|format)\(/.test(rhs)) t = 'str'
    else if (/^(list|sorted)\(/.test(rhs)) t = 'list'
    else if (/^(dict|dict\.fromkeys)\(/.test(rhs)) t = 'dict'
    else if (/^set\(/.test(rhs)) t = 'set'
    else if (/^tuple\(/.test(rhs)) t = 'tuple'
    else if (/^(int|len|ord|round)\(/.test(rhs)) t = 'int'
    else if (/^float\(/.test(rhs)) t = 'float'
    else if (/^(Counter)\s*\(/.test(rhs)) t = 'Counter'
    else if (/^(deque)\s*\(/.test(rhs)) t = 'deque'
    else if (/^(defaultdict)\s*\(/.test(rhs)) t = 'defaultdict'
    else if (/\.(split|join|strip|lstrip|rstrip|lower|upper|replace|format|find|rfind|startswith|endswith|zfill|title|capitalize)\(/.test(rhs)) t = 'str'
    if (t) map[name] = t
  }
  return map
}

function resolveMemberEntries (text, receiver, imports, inferred) {
  if (!receiver) return null
  let mod = imports.aliases[receiver] || receiver
  if (!pyData.modules[mod] && receiver.indexOf('.') !== -1) {
    const first = receiver.split('.')[0]
    if (imports.aliases[first]) mod = imports.aliases[first] + receiver.slice(first.length)
  }
  if (pyData.modules[mod]) return pyData.modules[mod]
  if (pyData.methods[receiver]) return pyData.methods[receiver]
  if (inferred[receiver] && pyData.methods[inferred[receiver]]) return pyData.methods[inferred[receiver]]
  return null
}

function globalEntries (imports) {
  const out = {}
  Object.assign(out, pyData.builtins)
  Object.keys(pyData.modules).forEach(m => {
    if (!out[m]) out[m] = { kind: 'module', doc: '标准库模块 ' + m }
  })
  Object.keys(imports.imported).forEach(name => {
    if (!out[name]) out[name] = imports.imported[name]
  })
  return out
}

function provideCompletion (monaco, model, position) {
  const word = model.getWordUntilPosition(position)
  const prefix = word.word || ''
  const range = wordRange(model, position)
  const line = model.getLineContent(position.lineNumber)
  const beforeCursor = line.slice(0, position.column - 1)
  const beforeWord = beforeCursor.slice(0, Math.max(0, beforeCursor.length - prefix.length))
  const text = model.getValue()
  const imports = parseImports(text)
  const inferred = inferVarTypes(text)

  // from math import sqrt
  let m = beforeCursor.match(/^\s*from\s+([A-Za-z_][\w.]*)\s+import\s+(?:\(?\s*)?(?:[A-Za-z_]\w*\s*,\s*)*([A-Za-z_]\w*)?$/)
  if (m) {
    const entries = pyData.modules[m[1]]
    if (!entries) return { suggestions: [] }
    return { suggestions: filterEntries(monaco, entries, prefix, range, 120) }
  }
  // import math / import math, os
  if (/^\s*import\s+(?:[A-Za-z_][\w.]*\s*,\s*)*[A-Za-z_][\w.]*$/.test(beforeCursor) || /^\s*import\s*$/.test(beforeCursor)) {
    const mods = {}
    Object.keys(pyData.modules).forEach(name => {
      mods[name] = { kind: 'module', doc: '标准库模块 ' + name }
    })
    return { suggestions: filterEntries(monaco, mods, prefix, range, 80) }
  }
  // module. / obj. / str.  (支持 os.path. 这类带点的模块名)
  m = beforeWord.match(/((?:[A-Za-z_]\w*\.)*[A-Za-z_]\w*)\s*\.\s*$/)
  if (m) {
    const entries = resolveMemberEntries(text, m[1], imports, inferred)
    if (!entries) return { suggestions: [] }
    return { suggestions: filterEntries(monaco, entries, prefix, range, 120) }
  }
  // global
  if (!prefix) return { suggestions: [] }
  const suggestions = filterEntries(monaco, globalEntries(imports), prefix, range, 80)
  const low = prefix.toLowerCase()
  pyData.keywords.forEach(k => {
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
    if ('([{<'.indexOf(ch) !== -1) depth++
    else if (')]}>'.indexOf(ch) !== -1 && depth > 0) depth--
    if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; continue }
    cur += ch
  }
  if (cur.trim()) parts.push(cur)
  return parts
}

function parseSignatureParams (sig) {
  const clean = String(sig || '').replace(/\[([^\]]*)\]/g, '$1')
  const open = clean.indexOf('(')
  const close = clean.lastIndexOf(')')
  if (open === -1 || close <= open) return []
  return splitTopLevel(clean.slice(open + 1, close))
    .map(p => p.trim())
    .filter(p => p && p !== '/' && p !== '*' && p !== '*,')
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
    if (ch === '"' || ch === "'") {
      // Python triple quotes / normal strings — simple handling
      quote = ch
      continue
    }
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push({ ch: ch, idx: i })
    } else if (ch === ')' || ch === ']' || ch === '}') {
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
  const m = before.match(/([A-Za-z_]\w*(?:\s*\.\s*[A-Za-z_]\w*)*)\s*$/)
  return m ? m[1].replace(/\s+/g, '') : null
}

function resolveCallee (callee, text, imports, inferred) {
  if (!callee) return null
  if (callee.indexOf('.') !== -1) {
    const dot = callee.lastIndexOf('.')
    const receiver = callee.slice(0, dot)
    const member = callee.slice(dot + 1)
    const entries = resolveMemberEntries(text, receiver, imports, inferred)
    return entries && entries[member] ? entries[member] : null
  }
  if (pyData.builtins[callee]) return pyData.builtins[callee]
  if (imports.imported[callee]) return imports.imported[callee]
  return null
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
  if (!callee) return null
  const imports = parseImports(model.getValue())
  const inferred = inferVarTypes(model.getValue())
  const entry = resolveCallee(callee, model.getValue(), imports, inferred)
  if (!entry || !entry.sig) return null
  const cleanSig = String(entry.sig).replace(/\[([^\]]*)\]/g, '$1')
  const params = parseSignatureParams(cleanSig)
  const label = cleanSig.indexOf('(') === 0 ? callee + cleanSig : cleanSig
  const active = Math.min(activeParamIndex(text, top.idx), Math.max(0, params.length - 1))
  return {
    value: {
      signatures: [{
        label: label,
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
  const name = w.word
  const line = model.getLineContent(position.lineNumber)
  const before = line.slice(0, w.startColumn - 1)
  const text = model.getValue()
  const imports = parseImports(text)
  const inferred = inferVarTypes(text)
  let entry = null
  let fullName = name
  const m = before.match(/((?:[A-Za-z_]\w*\.)*[A-Za-z_]\w*)\s*\.\s*$/)
  if (m) {
    const entries = resolveMemberEntries(text, m[1], imports, inferred)
    if (entries && entries[name]) {
      entry = entries[name]
      fullName = m[1] + '.' + name
    }
  } else {
    entry = pyData.builtins[name] || imports.imported[name]
    if (!entry && pyData.modules[name]) {
      entry = { kind: 'module', doc: '标准库模块 ' + name }
    }
  }
  if (!entry) return null
  const sig = entry.sig ? fullName + entry.sig : fullName
  const md = '```python\n' + sig + '\n```' + (entry.doc ? '\n\n' + entry.doc : '')
  return {
    contents: [{ value: md }],
    range: {
      startLineNumber: position.lineNumber, endLineNumber: position.lineNumber,
      startColumn: w.startColumn, endColumn: w.endColumn
    }
  }
}

export function registerPythonIntellisense (monaco) {
  if (registered || !monaco || !monaco.languages) return
  registered = true
  monaco.languages.registerCompletionItemProvider('python', {
    triggerCharacters: ['.', ' '],
    provideCompletionItems: (model, position) => provideCompletion(monaco, model, position)
  })
  monaco.languages.registerSignatureHelpProvider('python', {
    signatureHelpTriggerCharacters: ['(', ','],
    provideSignatureHelp: (model, position) => provideSignatureHelp(monaco, model, position)
  })
  monaco.languages.registerHoverProvider('python', {
    provideHover: (model, position) => provideHover(monaco, model, position)
  })
}
