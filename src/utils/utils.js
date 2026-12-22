import Vue from 'vue'
import storage from '@/utils/storage'
import { STORAGE_KEY } from '@/utils/constants'
import ojAPI from '@oj/api'

function submissionMemoryFormat (memory) {
  if (memory === undefined) return '--'
  // 1048576 = 1024 * 1024
  let t = parseInt(memory) / 1048576
  return String(t.toFixed(0)) + 'MB'
}

function submissionTimeFormat (time) {
  if (time === undefined) return '--'
  return time + 'ms'
}

function getACRate (acCount, totalCount) {
  let rate = totalCount === 0 ? 0.00 : (acCount / totalCount * 100).toFixed(2)
  return String(rate) + '%'
}

// 去掉值为空的项，返回object
function filterEmptyValue (object) {
  let query = {}
  Object.keys(object).forEach(key => {
    if (object[key] || object[key] === 0 || object[key] === false) {
      query[key] = object[key]
    }
  })
  return query
}

// 按指定字符数截断添加换行，非英文字符按指定字符的半数截断
function breakLongWords (value, length = 16) {
  let re
  if (escape(value).indexOf('%u') === -1) {
    // 没有中文
    re = new RegExp('(.{' + length + '})', 'g')
  } else {
    // 中文字符
    re = new RegExp('(.{' + (length / 2 + 1) + '})', 'g')
  }
  return value.replace(re, '$1\n')
}

function compareDisplayId (left, right) {
  let a = String(left || '')
  let b = String(right || '')
  // 自然排序：把题号拆成数字段和非数字段逐段比较。
  // 例：EXAM.2 < EXAM.10（纯字符串比较会把 EXAM.10 排在 EXAM.2 前面），
  //     1-1-2 < 1-1-10；纯数字（10 vs 9）和原来的行为一致。
  let aParts = a.match(/\d+|\D+/g) || []
  let bParts = b.match(/\d+|\D+/g) || []
  let len = Math.min(aParts.length, bParts.length)
  for (let i = 0; i < len; i++) {
    let x = aParts[i]
    let y = bParts[i]
    let xIsNumeric = /^\d+$/.test(x)
    let yIsNumeric = /^\d+$/.test(y)
    if (xIsNumeric && yIsNumeric) {
      // 去前导零后按长度、字典序比较，避免超长数字丢精度
      let nx = x.replace(/^0+(?=\d)/, '')
      let ny = y.replace(/^0+(?=\d)/, '')
      if (nx.length !== ny.length) {
        return nx.length - ny.length
      }
      if (nx !== ny) {
        return nx < ny ? -1 : 1
      }
      if (x.length !== y.length) {
        return x.length - y.length
      }
    } else {
      let diff = x.localeCompare(y)
      if (diff !== 0) {
        return diff
      }
    }
  }
  if (aParts.length !== bParts.length) {
    return aParts.length - bParts.length
  }
  return a.localeCompare(b)
}

function downloadFile (url) {
  return new Promise((resolve, reject) => {
    Vue.prototype.$http.get(url, {responseType: 'blob'}).then(resp => {
      let headers = resp.headers
      if (headers['content-type'].indexOf('json') !== -1) {
        let fr = new window.FileReader()
        if (resp.data.error) {
          Vue.prototype.$error(resp.data.error)
        } else {
          Vue.prototype.$error('Invalid file format')
        }
        fr.onload = (event) => {
          let data = JSON.parse(event.target.result)
          if (data.error) {
            Vue.prototype.$error(data.data)
          } else {
            Vue.prototype.$error('Invalid file format')
          }
        }
        let b = new window.Blob([resp.data], {type: 'application/json'})
        fr.readAsText(b)
        return
      }
      let link = document.createElement('a')
      link.href = window.URL.createObjectURL(new window.Blob([resp.data], {type: headers['content-type']}))
      link.download = (headers['content-disposition'] || '').split('filename=')[1]
      document.body.appendChild(link)
      link.click()
      link.remove()
      resolve()
    }).catch(() => {})
  })
}

function getLanguages () {
  return new Promise((resolve, reject) => {
    let languages = storage.get(STORAGE_KEY.languages)
    if (languages) {
      resolve(languages)
    }
    ojAPI.getLanguages().then(res => {
      let languages = res.data.data.languages
      storage.set(STORAGE_KEY.languages, languages)
      resolve(languages)
    }, err => {
      reject(err)
    })
  })
}

export default {
  submissionMemoryFormat: submissionMemoryFormat,
  submissionTimeFormat: submissionTimeFormat,
  getACRate: getACRate,
  filterEmptyValue: filterEmptyValue,
  breakLongWords: breakLongWords,
  compareDisplayId: compareDisplayId,
  downloadFile: downloadFile,
  getLanguages: getLanguages
}
