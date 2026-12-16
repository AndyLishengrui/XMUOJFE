import cppData from './cpp_completion.json'

let registered = false
const CPP_TYPES = Object.keys(cppData.types)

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
  if (k === 'method') return K.Method
  if (k === 'field') return K.Field
  if (k === 'keyword') return K.Keyword
  if (k === 'constant') return K.Constant
  if (k === 'module') return K.Module
  return K.Variable
}

function makeItem (monaco, name, entry, range, prefix, extraKind) {
  const item = {
    label: name,
    kind: kindOf(monaco, extraKind || entry.kind || 'function'),
    insertText: name,
    range,
    sortText: (prefix && name.toLowerCase() === prefix.toLowerCase() ? '0' : '1') + name.toLowerCase()
  }
  if (entry.sig) item.detail = entry.sig.indexOf('(') === -1 ? entry.sig : entry.sig
  else if (entry.header) item.detail = entry.header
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

function inferTypes (text) {
  const map = { cin: 'istream', cout: 'ostream', cerr: 'ostream', clog: 'ostream' }
  for (const t of CPP_TYPES) {
    const mod = t === 'istream' || t === 'ostream' || t === 'ios' || t === 'stringstream' ? '' : ''
    const re = new RegExp('\\b(?:std\\s*::\\s*)?' + t + '\\s*(?:<[^;\\n{}]*>)?\\s*[&*]*\\s*([A-Za-z_]\\w*)', 'g')
    let m
    while ((m = re.exec(text))) {
      map[m[1]] = t
    }
    // string a, b; 这类逗号声明
    const reList = new RegExp('\\b(?:std\\s*::\\s*)?' + t + '\\s*(?:<[^;\\n{}]*>)?\\s*[&*]*\\s*([A-Za-z_]\\w*(?:\\s*,\\s*[A-Za-z_]\\w*)+)\\s*(?:=|;|\\[)', 'g')
    while ((m = reList.exec(text))) {
      m[1].split(',').forEach(part => {
        const nm = part.trim().match(/^([A-Za-z_]\w*)/)
        if (nm) map[nm[1]] = t
      })
    }
  }
  return map
}

function membersForType (type) {
  const t = cppData.types[type]
  return t ? t.members : null
}

function provideCompletion (monaco, model, position) {
  const word = model.getWordUntilPosition(position)
  const prefix = word.word || ''
  let range = wordRange(model, position)
  const line = model.getLineContent(position.lineNumber)
  const beforeCursor = line.slice(0, position.column - 1)
  const beforeWord = beforeCursor.slice(0, Math.max(0, beforeCursor.length - prefix.length))
  const text = model.getValue()

  // #include <...> / #include "..."
  const inc = beforeCursor.match(/^\s*#\s*include\s*([<"])([A-Za-z0-9_./]*)$/)
  if (inc) {
    const typed = inc[2]
    const suggestions = []
    cppData.headers.forEach(h => {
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

  // std::
  if (/::\s*$/.test(beforeWord)) {
    const all = {}
    Object.keys(cppData.globals).forEach(n => { all[n] = cppData.globals[n] })
    CPP_TYPES.forEach(t => {
      if (!all[t]) {
        all[t] = { kind: 'class', doc: cppData.types[t].doc || '', header: cppData.types[t].header || '' }
      }
    })
    return { suggestions: filterEntries(monaco, all, prefix, range, 100) }
  }

  // obj. / ptr->
  let m = beforeWord.match(/([A-Za-z_]\w*)\s*(?:\.|->)\s*$/)
  if (m) {
    const types = inferTypes(text)
    const typ = types[m[1]]
    if (!typ) return { suggestions: [] }
    const members = membersForType(typ)
    if (!members) return { suggestions: [] }
    return { suggestions: filterEntries(monaco, members, prefix, range, 120) }
  }

  if (!prefix) return { suggestions: [] }
  // 全局：函数 / 类型 / 关键字
  const all = {}
  Object.keys(cppData.globals).forEach(n => { all[n] = cppData.globals[n] })
  CPP_TYPES.forEach(t => {
    if (!all[t]) {
      all[t] = { kind: 'class', doc: cppData.types[t].doc || '', header: cppData.types[t].header || '' }
    }
  })
  const suggestions = filterEntries(monaco, all, prefix, range, 80)
  const low = prefix.toLowerCase()
  cppData.keywords.forEach(k => {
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
  const m = before.match(/([A-Za-z_]\w*(?:\s*(?:\.|->|::)\s*[A-Za-z_]\w*)*)\s*$/)
  return m ? m[1].replace(/\s+/g, '') : null
}

function findUniqueMember (name) {
  let found = null
  for (const t of CPP_TYPES) {
    const members = cppData.types[t].members || {}
    if (members[name]) {
      if (found) return null
      found = members[name]
    }
  }
  return found
}

function resolveCallee (callee, text) {
  if (!callee) return null
  if (callee.indexOf('.') !== -1 || callee.indexOf('->') !== -1) {
    let parts
    if (callee.indexOf('->') !== -1) parts = callee.split('->')
    else parts = callee.split('.')
    if (parts.length >= 2) {
      const receiver = parts[parts.length - 2]
      const member = parts[parts.length - 1]
      const types = inferTypes(text)
      const typ = types[receiver]
      if (typ && cppData.types[typ].members[member]) return cppData.types[typ].members[member]
    }
  }
  if (callee.indexOf('::') !== -1) {
    const last = callee.split('::').pop()
    if (cppData.globals[last]) return cppData.globals[last]
  }
  if (cppData.globals[callee]) return cppData.globals[callee]
  return findUniqueMember(callee)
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
  if (!callee || callee === 'if' || callee === 'for' || callee === 'while' || callee === 'switch' || callee === 'catch') return null
  const full = model.getValue()
  const entry = resolveCallee(callee, full)
  if (!entry || !entry.sig) return null
  const cleanSig = String(entry.sig).replace(/\[([^\]]*)\]/g, '$1')
  const params = parseParams(cleanSig)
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
  let entry = null
  let fullName = name
  const m = before.match(/([A-Za-z_]\w*)\s*(?:\.|->)\s*$/)
  if (m) {
    const typ = inferTypes(text)[m[1]]
    if (typ && cppData.types[typ].members[name]) {
      entry = cppData.types[typ].members[name]
      fullName = m[1] + (before.indexOf('->') !== -1 ? '->' : '.') + name
    }
  } else {
    entry = cppData.globals[name]
    if (!entry) return null
  }
  if (!entry) return null
  const sig = entry.sig || fullName
  const md = '```cpp\n' + sig + '\n```' + (entry.doc ? '\n\n' + entry.doc : '')
  return {
    contents: [{ value: md }],
    range: {
      startLineNumber: position.lineNumber, endLineNumber: position.lineNumber,
      startColumn: w.startColumn, endColumn: w.endColumn
    }
  }
}

export function registerCppIntellisense (monaco) {
  if (registered || !monaco || !monaco.languages) return
  registered = true
  monaco.languages.registerCompletionItemProvider('cpp', {
    triggerCharacters: ['.', '>', ':', '<', ' '],
    provideCompletionItems: (model, position) => provideCompletion(monaco, model, position)
  })
  monaco.languages.registerSignatureHelpProvider('cpp', {
    signatureHelpTriggerCharacters: ['(', ','],
    provideSignatureHelp: (model, position) => provideSignatureHelp(monaco, model, position)
  })
  monaco.languages.registerHoverProvider('cpp', {
    provideHover: (model, position) => provideHover(monaco, model, position)
  })
}
