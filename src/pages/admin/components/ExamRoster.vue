<template>
  <div class="exam-roster">
    <div class="roster-toolbar">
      <el-input
        v-model="keyword"
        size="small"
        clearable
        prefix-icon="el-icon-search"
        placeholder="筛选名单（学号/姓名）"
        class="roster-search">
      </el-input>
      <span class="roster-count">已选 <b>{{ value.length }}</b> 人</span>
      <span class="grow"></span>
      <el-button size="small" icon="el-icon-plus" @click="openAdd">搜索添加</el-button>
      <el-button size="small" icon="el-icon-upload2" @click="openImport">批量导入</el-button>
      <el-button size="small" type="danger" plain :disabled="!value.length" @click="clearAll">清空</el-button>
    </div>

    <el-table :data="pagedRows" size="small" height="320" border style="width: 100%">
      <el-table-column prop="username" label="学号 / 用户名" min-width="160"></el-table-column>
      <el-table-column prop="real_name" label="姓名" min-width="120">
        <template slot-scope="scope">{{ scope.row.real_name || '—' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="90" align="center">
        <template slot-scope="scope">
          <el-button type="text" @click="removeUser(scope.row.username)">移除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <div class="roster-pager" v-if="filteredRows.length > rosterPageSize">
      <el-pagination
        background
        layout="total, prev, pager, next"
        :total="filteredRows.length"
        :page-size="rosterPageSize"
        :current-page.sync="rosterPage">
      </el-pagination>
    </div>
    <div v-if="unknown.length" class="roster-warn">
      名单中有 {{ unknown.length }} 个账号不存在：{{ unknown.slice(0, 10).join('、') }}{{ unknown.length > 10 ? '…' : '' }}
    </div>

    <!-- 搜索添加 -->
    <el-dialog title="添加考试学生" :visible.sync="addVisible" width="760px" @opened="focusAdd">
      <div class="add-toolbar">
        <el-input
          ref="addInput"
          v-model="addKeyword"
          size="small"
          clearable
          prefix-icon="el-icon-search"
          placeholder="输入学号/姓名搜索"
          style="width: 260px"
          @keyup.enter.native="searchCandidates"
          @clear="searchCandidates">
        </el-input>
        <el-button size="small" type="primary" @click="searchCandidates">搜索</el-button>
        <span class="muted">仅显示普通学生账号；已在名单中的不会重复列出。</span>
      </div>
      <el-table
        ref="candidateTable"
        v-loading="addLoading"
        :data="candidates"
        size="small"
        height="360"
        border
        @selection-change="onCandidateSelect">
        <el-table-column type="selection" width="44"></el-table-column>
        <el-table-column prop="username" label="学号 / 用户名" min-width="150"></el-table-column>
        <el-table-column prop="real_name" label="姓名" min-width="120"></el-table-column>
        <el-table-column prop="school" label="班级/学校" min-width="130"></el-table-column>
      </el-table>
      <div class="roster-pager">
        <el-pagination
          background
          layout="total, prev, pager, next"
          :total="candidateTotal"
          :page-size="candidatePageSize"
          :current-page.sync="candidatePage"
          @current-change="searchCandidates">
        </el-pagination>
      </div>
      <div slot="footer">
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" :disabled="!candidateSelected.length" @click="addSelected">
          添加所选（{{ candidateSelected.length }}）
        </el-button>
      </div>
    </el-dialog>

    <!-- 批量导入 -->
    <el-dialog title="批量导入考试名单" :visible.sync="importVisible" width="640px">
      <div class="import-tip">
        每行一个学号/用户名。可直接从 Excel 粘贴两列（学号+姓名）或上传 CSV/TXT；
        只取每行第一列，表头会被忽略。保存比赛时会由后端再次校验账号是否存在。
      </div>
      <el-input
        v-model="importText"
        type="textarea"
        :rows="10"
        placeholder="例如：&#10;22920262203387&#10;22920262203388">
      </el-input>
      <div class="import-file">
        <input ref="fileInput" type="file" accept=".csv,.txt" style="display:none" @change="onImportFile">
        <el-button size="small" icon="el-icon-folder-opened" @click="$refs.fileInput.click()">选择 CSV/TXT</el-button>
        <span class="muted">Excel 请先另存为 CSV。</span>
      </div>
      <div v-if="importUnknown.length" class="roster-warn">
        以下 {{ importUnknown.length }} 个账号不存在，将被跳过：{{ importUnknown.slice(0, 10).join('、') }}{{ importUnknown.length > 10 ? '…' : '' }}
      </div>
      <div slot="footer">
        <el-button @click="importVisible = false">取消</el-button>
        <el-button type="primary" :loading="importLoading" @click="doImport">导入</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
  import api from '../api'

  const SKIP_HEADER = /^(学号|姓名|用户名|username|name|id)$/i

  export default {
    name: 'ExamRoster',
    props: {
      value: {
        type: Array,
        default: () => []
      }
    },
    data () {
      return {
        keyword: '',
        rosterPage: 1,
        rosterPageSize: 20,
        names: {},
        unknown: [],
        addVisible: false,
        addKeyword: '',
        addLoading: false,
        candidates: [],
        candidateTotal: 0,
        candidatePage: 1,
        candidatePageSize: 10,
        candidateSelected: [],
        importVisible: false,
        importText: '',
        importLoading: false,
        importUnknown: []
      }
    },
    computed: {
      rows () {
        return (this.value || []).map(username => ({
          username,
          real_name: (this.names[username] && this.names[username].real_name) || ''
        }))
      },
      filteredRows () {
        const kw = this.keyword.trim().toLowerCase()
        if (!kw) return this.rows
        return this.rows.filter(r => r.username.toLowerCase().includes(kw) ||
          (r.real_name || '').toLowerCase().includes(kw))
      },
      pagedRows () {
        const start = (this.rosterPage - 1) * this.rosterPageSize
        return this.filteredRows.slice(start, start + this.rosterPageSize)
      }
    },
    watch: {
      value: {
        handler () {
          this.loadNames()
        },
        deep: true
      },
      keyword () {
        this.rosterPage = 1
      }
    },
    mounted () {
      this.loadNames()
    },
    methods: {
      emitValue (list) {
        this.$emit('input', Array.from(new Set(list.filter(Boolean))))
      },
      loadNames () {
        const usernames = (this.value || []).slice(0, 2000)
        if (!usernames.length) {
          this.names = {}
          this.unknown = []
          return
        }
        api.lookupUsers(usernames).then(res => {
          const data = res.data.data
          const map = {}
          for (const u of data.users) map[u.username] = u
          this.names = map
          this.unknown = data.unknown || []
        })
      },
      removeUser (username) {
        this.emitValue(this.value.filter(u => u !== username))
      },
      clearAll () {
        this.$confirm('确定清空整份考试名单吗？清空后考试期间会锁定全部非管理员。', '警告', {
          type: 'warning'
        }).then(() => this.emitValue([])).catch(() => {})
      },
      openAdd () {
        this.addVisible = true
        this.addKeyword = ''
        this.candidatePage = 1
        this.candidateSelected = []
        this.searchCandidates()
      },
      focusAdd () {
        if (this.$refs.addInput) this.$refs.addInput.focus()
      },
      searchCandidates () {
        this.addLoading = true
        const offset = (this.candidatePage - 1) * this.candidatePageSize
        api.getUserList(offset, this.candidatePageSize, this.addKeyword.trim()).then(res => {
          this.addLoading = false
          const data = res.data.data
          const inRoster = new Set(this.value)
          this.candidateTotal = data.total
          this.candidates = (data.results || []).filter(u =>
            (u.admin_type === 'Regular User' || !u.admin_type) && !inRoster.has(u.username))
        }, () => {
          this.addLoading = false
        })
      },
      onCandidateSelect (rows) {
        this.candidateSelected = rows
      },
      addSelected () {
        if (!this.candidateSelected.length) return
        const next = this.value.slice()
        for (const u of this.candidateSelected) {
          if (!next.includes(u.username)) next.push(u.username)
        }
        this.emitValue(next)
        this.addVisible = false
      },
      openImport () {
        this.importVisible = true
        this.importText = ''
        this.importUnknown = []
      },
      onImportFile (e) {
        const file = e.target.files && e.target.files[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = () => {
          this.importText = String(reader.result || '')
        }
        reader.readAsText(file, 'utf-8')
        e.target.value = ''
      },
      parseImport (text) {
        const tokens = String(text || '')
          .split(/\r?\n/)
          .map(line => line.split(/[\s,，;；\t]+/)[0].trim())
          .filter(s => s && !SKIP_HEADER.test(s))
        return Array.from(new Set(tokens))
      },
      doImport () {
        const tokens = this.parseImport(this.importText)
        if (!tokens.length) {
          this.$message.warning('没有解析到学号')
          return
        }
        this.importLoading = true
        api.lookupUsers(tokens.slice(0, 2000)).then(res => {
          const data = res.data.data
          const known = new Set(data.users.map(u => u.username))
          this.importUnknown = data.unknown || []
          const next = this.value.slice()
          for (const name of tokens) {
            if (known.has(name) && !next.includes(name)) next.push(name)
          }
          this.emitValue(next)
          this.importLoading = false
          this.importVisible = false
          this.$message.success(`已加入 ${next.length - this.value.length} 人`)
        }, () => {
          this.importLoading = false
        })
      }
    }
  }
</script>

<style scoped>
.exam-roster { width: 100%; }
.roster-toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.roster-search { width: 240px; }
.roster-count { color: #606266; font-size: 13px; }
.grow { flex: 1; }
.roster-pager { margin-top: 8px; text-align: right; }
.roster-warn { margin-top: 6px; color: #e6a23c; font-size: 12px; }
.add-toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.muted { color: #909399; font-size: 12px; }
.import-tip { color: #606266; font-size: 13px; line-height: 1.7; margin-bottom: 10px; }
.import-file { margin-top: 8px; display: flex; align-items: center; gap: 8px; }
</style>
