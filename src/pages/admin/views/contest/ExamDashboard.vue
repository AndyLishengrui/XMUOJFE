<template>
  <div class="view">
    <Panel>
      <template slot="title">
        考试看板
        <span v-if="data.contest && data.contest.title" class="board-title">· {{ data.contest.title }}</span>
      </template>
      <div class="board-toolbar">
        <el-select
          v-if="showClassSelect"
          v-model="classFilter"
          size="small"
          placeholder="全部班级 / 老师"
          style="width: 230px"
          @change="reload">
          <el-option v-if="isOwner" label="全部班级 / 老师" value=""></el-option>
          <el-option
            v-if="isOwner && data.unassigned_count"
            :label="'未分班（' + data.unassigned_count + '）'"
            value="unassigned">
          </el-option>
          <el-option
            v-for="c in classOptions"
            :key="'cls-' + c.id"
            :label="classOptionLabel(c)"
            :value="String(c.id)">
          </el-option>
        </el-select>
        <el-input
          v-model="keyword"
          size="small"
          clearable
          prefix-icon="el-icon-search"
          placeholder="搜索学号/姓名/IP"
          style="width: 220px"
          @keyup.enter.native="reload"
          @clear="reload">
        </el-input>
        <el-select
          v-model="statusFilter"
          size="small"
          placeholder="全部状态"
          style="width: 130px"
          @change="reload">
          <el-option label="全部状态" value=""></el-option>
          <el-option label="未进入" value="not_started"></el-option>
          <el-option label="已进入未提交" value="entered"></el-option>
          <el-option label="已提交" value="submitted"></el-option>
          <el-option label="全部未提交" value="unsubmitted"></el-option>
          <el-option label="异常（IP/同IP）" value="anomaly"></el-option>
        </el-select>
        <el-select
          v-model="sort"
          size="small"
          style="width: 130px"
          @change="reload">
          <el-option label="按总分" value="score"></el-option>
          <el-option label="按最近活动" value="activity"></el-option>
          <el-option label="按提交次数" value="submissions"></el-option>
          <el-option label="按学号" value="username"></el-option>
          <el-option label="异常优先" value="anomaly"></el-option>
        </el-select>
        <el-button size="small" icon="el-icon-refresh" @click="reload">刷新</el-button>
        <el-switch v-model="autoRefresh" active-text="自动刷新（15 秒）"></el-switch>
        <span class="grow"></span>
        <el-button
          size="small"
          icon="el-icon-download"
          :disabled="!data.roster_configured"
          @click="exportXlsx">导出 xlsx</el-button>
        <el-button v-if="canManage" size="small" @click="goEdit">编辑考试</el-button>
      </div>

      <el-alert
        v-if="data.exam_global"
        type="error"
        :closable="false"
        show-icon
        title="本场考试已开启「全站锁定」：考试期间将锁定所有非管理员（含其他课程）。">
      </el-alert>
      <el-alert
        v-else-if="!data.roster_configured"
        type="warning"
        :closable="false"
        show-icon
        title="本场考试还没有配置考试名单：不会锁定任何学生，也无法发布为可见考试。请先在编辑页填写名单。">
      </el-alert>
      <el-alert
        v-if="isTeacher"
        type="info"
        :closable="false"
        show-icon
        :title="'任课老师视图：仅显示 ' + teacherScopeText + ' 的名单学生（只读，可导出本班）'">
      </el-alert>

      <div v-if="examPw && canManage" v-loading="examPwLoading" class="exam-pw-box">
        <div class="exam-pw-head">
          <span class="exam-pw-title">考试密码重置</span>
          <el-tag size="mini" :type="examPwStateTag">{{ examPwStateText }}</el-tag>
          <span v-if="examPw.batch" class="exam-pw-batch-text">{{ examPwBatchText }}</span>
        </div>
        <div class="exam-pw-desc">
          开考后 <b>{{ pwForm.delay_minutes }}</b> 分钟，自动把名单内学生密码重置为「规则 + 后缀」
          （如 <code>{{ pwPreview }}</code>）；考试结束或关闭考试模式后自动还原原密码。
          已登录的学生<b>不会被踢下线</b>，只影响之后的新登录；管理员/停用账号/名单外学生不受影响。
        </div>
        <el-alert
          v-if="!examPw.contest.is_exam"
          type="info"
          :closable="false"
          show-icon
          title="仅「考试模式」的比赛可用：请先在编辑比赛页打开考试模式。">
        </el-alert>
        <el-alert
          v-else-if="examPw.roster_count === 0"
          type="warning"
          :closable="false"
          show-icon
          title="考试名单为空，无法启用或重置考试密码；请先在编辑比赛页填写名单。">
        </el-alert>
        <el-alert
          v-if="examPw.batch && examPw.batch.active"
          type="warning"
          :closable="false"
          show-icon
          title="考试密码生效中：此时不能修改设置；如需改规则，请先「立即还原」再保存。">
        </el-alert>
        <div class="exam-pw-form">
          <el-switch
            v-model="pwForm.enabled"
            active-text="开考后自动重置"
            :disabled="!examPw.can_save || !examPw.contest.is_exam">
          </el-switch>
          <span class="exam-pw-label">开考后</span>
          <el-input-number
            v-model="pwForm.delay_minutes"
            size="mini"
            :min="0"
            :max="1440"
            :disabled="!examPw.can_save">
          </el-input-number>
          <span class="exam-pw-label">分钟</span>
          <span class="exam-pw-label">规则</span>
          <el-select
            v-model="pwForm.rule"
            size="mini"
            style="width: 140px"
            :disabled="!examPw.can_save">
            <el-option label="学号后 4 位" value="sid4"></el-option>
            <el-option label="学号后 6 位" value="sid6"></el-option>
            <el-option label="完整学号" value="sid"></el-option>
            <el-option label="自定义模板" value="custom"></el-option>
          </el-select>
          <el-input
            v-if="pwForm.rule === 'custom'"
            v-model="pwForm.template"
            size="mini"
            placeholder="如 {sid4}"
            style="width: 130px"
            :disabled="!examPw.can_save">
          </el-input>
          <span class="exam-pw-label">后缀</span>
          <el-input
            v-model="pwForm.suffix"
            size="mini"
            placeholder="xmuExam"
            style="width: 130px"
            :disabled="!examPw.can_save">
          </el-input>
          <el-button
            size="mini"
            type="primary"
            :loading="pwSaving"
            :disabled="!examPw.can_save || !examPw.contest.is_exam"
            @click="saveExamPw">保存设置</el-button>
        </div>
        <div v-if="examPw.sample" class="exam-pw-preview">
          示例：{{ examPw.sample.real_name ? examPw.sample.real_name + '（' + examPw.sample.username + '）' : examPw.sample.username }}
          → <code>{{ pwPreview }}</code>
          <span v-if="examPw.policy.trigger_at" class="exam-pw-trigger">
            触发时间：{{ fmtTime(examPw.policy.trigger_at) }}
          </span>
        </div>
        <div class="exam-pw-actions">
          <el-button
            size="mini"
            type="warning"
            :loading="pwActing === 'reset'"
            :disabled="!examPw.can_reset"
            @click="resetExamPwNow">立即重置</el-button>
          <el-button
            size="mini"
            type="danger"
            :loading="pwActing === 'restore'"
            :disabled="!examPw.can_restore"
            @click="restoreExamPwNow">立即还原</el-button>
          <el-button
            size="mini"
            icon="el-icon-download"
            :disabled="!examPw.can_export"
            @click="exportExamPw">下载密码表</el-button>
        </div>
      </div>

      <div class="stat-row">
        <div class="stat-card"><b>{{ data.summary.total }}</b><span>名单人数</span></div>
        <div class="stat-card"><b>{{ data.summary.entered }}</b><span>已进入</span></div>
        <div class="stat-card"><b>{{ data.summary.submitted }}</b><span>已提交</span></div>
        <div class="stat-card"><b>{{ data.summary.unsubmitted }}</b><span>未提交</span></div>
        <div class="stat-card"><b>{{ data.summary.ac_users }}</b><span>有 AC</span></div>
        <div class="stat-card"><b>{{ data.summary.avg_score }}</b><span>平均总分</span></div>
        <div class="stat-card" :class="{'stat-warn': data.summary.ip_changed > 0}">
          <b>{{ data.summary.ip_changed }}</b><span>IP 变化</span>
        </div>
        <div class="stat-card" :class="{'stat-warn': data.summary.shared_ip_pairs > 0}">
          <b>{{ data.summary.shared_ip_pairs }}</b><span>同 IP 对</span>
        </div>
      </div>

      <div
        v-if="data.roster_configured && hasAnomalies"
        class="anomaly-box">
        <div class="anomaly-title">异常提示 <span class="anomaly-tip">（同 IP 只代表疑似同网络，不作作弊结论）</span></div>
        <div v-if="anomalies.ip_changed.length" class="anomaly-row">
          <span class="anomaly-label">IP 变化</span>
          <el-tag
            v-for="item in anomalies.ip_changed"
            :key="'ipc-' + item.username"
            size="small"
            type="warning"
            class="clickable-tag"
            :title="item.ip_list.join(' → ')"
            @click="filterBy(item.username)">
            {{ item.real_name || item.username }} {{ item.ip_list.join(' → ') }}
          </el-tag>
        </div>
        <div v-if="anomalies.shared_ips.length" class="anomaly-row">
          <span class="anomaly-label">同 IP</span>
          <el-tag
            v-for="item in anomalies.shared_ips"
            :key="'shared-' + item.ip"
            size="small"
            type="danger"
            class="clickable-tag"
            @click="filterBy(item.ip)">
            {{ item.ip }} · {{ sharedUsers(item) }}
          </el-tag>
        </div>
        <div v-if="anomalies.outsiders.length" class="anomaly-row">
          <span class="anomaly-label">名单外提交</span>
          <el-tag
            v-for="item in anomalies.outsiders"
            :key="'out-' + item.username"
            size="small"
            type="info">
            {{ item.real_name || item.username }}（{{ item.submission_count }} 次）
          </el-tag>
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="data.rows"
        size="small"
        border
        style="width: 100%"
        empty-text="暂无名单学生">
        <el-table-column prop="username" label="学号 / 用户名" min-width="160"></el-table-column>
        <el-table-column prop="real_name" label="姓名" min-width="100">
          <template slot-scope="scope">{{ scope.row.real_name || '—' }}</template>
        </el-table-column>
        <el-table-column label="班级 / 任课老师" min-width="170">
          <template slot-scope="scope">
            <template v-if="scope.row.class_names">
              <span>{{ scope.row.class_names }}</span>
              <span v-if="scope.row.teacher_names" class="class-teacher"> · {{ scope.row.teacher_names }}</span>
            </template>
            <span v-else class="ip-muted">未分班</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="110" align="center">
          <template slot-scope="scope">
            <el-tag size="small" :type="statusType(scope.row.status)">{{ statusText(scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="IP（首次 → 最近）" min-width="230">
          <template slot-scope="scope">
            <span v-if="!scope.row.first_ip && !scope.row.last_ip" class="ip-muted">—</span>
            <span v-else class="ip-text" :title="ipTitle(scope.row)">
              <span>{{ scope.row.first_ip || '—' }}</span>
              <template v-if="showArrow(scope.row)">
                <span class="ip-arrow">→</span>
                <span class="ip-changed">{{ scope.row.last_ip }}</span>
              </template>
            </span>
          </template>
        </el-table-column>
        <el-table-column label="IP 数" width="75" align="center">
          <template slot-scope="scope">
            <el-tag v-if="scope.row.distinct_ip_count > 1" size="small" type="warning">
              {{ scope.row.distinct_ip_count }}
            </el-tag>
            <span v-else>{{ scope.row.distinct_ip_count || 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="同 IP" width="80" align="center">
          <template slot-scope="scope">
            <el-tooltip
              v-if="scope.row.shared_ip_with && scope.row.shared_ip_with.length"
              :content="sharedText(scope.row)"
              placement="top">
              <el-tag size="small" type="danger">同 IP</el-tag>
            </el-tooltip>
            <span v-else class="ip-muted">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="enter_count" label="进入次数" width="85" align="center"></el-table-column>
        <el-table-column prop="submission_count" label="提交数" width="75" align="center"></el-table-column>
        <el-table-column prop="accepted_count" label="AC 数" width="70" align="center"></el-table-column>
        <el-table-column prop="total_score" label="总分" width="75" align="center"></el-table-column>
        <el-table-column label="用时" width="95" align="center">
          <template slot-scope="scope">
            <span
              v-if="scope.row.elapsed_seconds !== null && scope.row.elapsed_seconds !== undefined"
              :title="scope.row.finish_time ? '完成于 ' + fmtTime(scope.row.finish_time) : ''">
              {{ fmtElapsed(scope.row.elapsed_seconds) }}
            </span>
            <span v-else class="ip-muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="最后活动" min-width="150" align="center">
          <template slot-scope="scope">{{ fmtTime(scope.row.last_activity) }}</template>
        </el-table-column>
      </el-table>

      <div class="board-pager">
        <el-pagination
          background
          layout="total, prev, pager, next, sizes"
          :total="data.total"
          :page-size="limit"
          :page-sizes="[20, 50, 100, 200]"
          :current-page.sync="page"
          @current-change="load"
          @size-change="onSizeChange">
        </el-pagination>
      </div>
    </Panel>
  </div>
</template>

<script>
  import api from '../../api.js'
  import utils from '@/utils/utils'
  import time from '@/utils/time'

  export default {
    name: 'ExamDashboard',
    data () {
      return {
        contestId: this.$route.params.contestId,
        keyword: '',
        classFilter: '',
        statusFilter: '',
        sort: 'score',
        page: 1,
        limit: 50,
        loading: false,
        autoRefresh: true,
        timer: null,
        // 考试密码重置面板
        examPw: null,
        examPwLoading: false,
        pwFormInit: false,
        pwSaving: false,
        pwActing: '',
        pwForm: {
          enabled: false,
          delay_minutes: 30,
          rule: 'sid4',
          template: '',
          suffix: 'xmuExam'
        },
        data: {
          contest: {},
          exam_global: false,
          roster_configured: true,
          summary: {
            total: 0,
            entered: 0,
            not_entered: 0,
            submitted: 0,
            unsubmitted: 0,
            ac_users: 0,
            avg_score: 0,
            ip_changed: 0,
            shared_ip_pairs: 0,
            outsider_submissions: 0
          },
          anomalies: {ip_changed: [], shared_ips: [], outsiders: []},
          rows: [],
          total: 0,
          viewer: {role: 'owner', can_manage: true, class_ids: []},
          classes: [],
          can_manage: true,
          unassigned_count: 0,
          filters: {}
        }
      }
    },
    computed: {
      isOwner () {
        return !this.data.viewer || this.data.viewer.role !== 'teacher'
      },
      isTeacher () {
        return Boolean(this.data.viewer && this.data.viewer.role === 'teacher')
      },
      canManage () {
        return this.data.can_manage !== false
      },
      classOptions () {
        return this.data.classes || []
      },
      showClassSelect () {
        if (this.isOwner) {
          return this.classOptions.length > 0 || this.data.unassigned_count > 0
        }
        return this.classOptions.length > 1
      },
      teacherScopeText () {
        const names = this.classOptions.map(c => this.classOptionLabel(c, false))
        return names.length ? names.join('、') : '本班'
      },
      anomalies () {
        return this.data.anomalies || {ip_changed: [], shared_ips: [], outsiders: []}
      },
      hasAnomalies () {
        const a = this.anomalies
        return (a.ip_changed && a.ip_changed.length) ||
          (a.shared_ips && a.shared_ips.length) ||
          (a.outsiders && a.outsiders.length)
      },
      examPwStateText () {
        const s = this.examPw && this.examPw.state
        return {
          active: '已重置（生效中）',
          scheduled: '已启用，等待触发',
          due: '已启用，即将触发',
          restored: '已还原',
          inactive: '未生效（不在考试窗口）',
          disabled: '未启用'
        }[s] || '未启用'
      },
      examPwStateTag () {
        const s = this.examPw && this.examPw.state
        return {
          active: 'warning',
          scheduled: 'success',
          due: 'success',
          restored: 'info',
          inactive: 'info'
        }[s] || 'info'
      },
      examPwBatchText () {
        const b = this.examPw && this.examPw.batch
        if (!b) return ''
        const skipped = (b.skipped_users || []).length
        const skipText = skipped ? '，跳过 ' + skipped + ' 人' : ''
        if (b.active) {
          return '已重置 ' + b.reset_count + ' 人' + skipText +
            '（' + (b.trigger === 'manual' ? '手动' : '自动') + '，' + this.fmtTime(b.created_at) + '）'
        }
        let text = '最近一次：' + this.fmtTime(b.created_at) + ' 重置 ' + b.reset_count + ' 人' +
          skipText + '，' + this.fmtTime(b.restored_at) + ' 还原 ' + b.restored_count + ' 人'
        const rs = (b.restore_skipped_users || []).length
        if (rs) text += '；' + rs + ' 人密码已被改动，未覆盖'
        return text
      },
      pwPreview () {
        const sample = this.examPw && this.examPw.sample
        if (!sample || !sample.username) return '—'
        return this.buildExamPassword(sample.username)
      },
      pwFormChanged () {
        const p = this.examPw && this.examPw.policy
        if (!p) return false
        return Number(this.pwForm.delay_minutes) !== Number(p.delay_minutes) ||
          !!this.pwForm.enabled !== !!p.enabled ||
          this.pwForm.rule !== p.rule ||
          (this.pwForm.template || '') !== (p.template || '') ||
          (this.pwForm.suffix || '') !== (p.suffix || '')
      }
    },
    mounted () {
      this.load()
      this.timer = setInterval(() => {
        if (this.autoRefresh) {
          this.load(true)
          if (this.canManage) this.loadExamPw(true)
        }
      }, 15000)
    },
    beforeDestroy () {
      if (this.timer) clearInterval(this.timer)
    },
    methods: {
      load (silent = false) {
        if (!silent) this.loading = true
        api.getExamDashboard(this.contestId, {
          keyword: this.keyword.trim(),
          class_id: this.classFilter,
          status: this.statusFilter,
          sort: this.sort,
          page: this.page,
          limit: this.limit
        }).then(res => {
          this.loading = false
          const payload = res.data.data
          if (!payload.anomalies) {
            payload.anomalies = {ip_changed: [], shared_ips: [], outsiders: []}
          }
          this.data = payload
          // 只有创建者/超管需要拉考试密码面板（任课老师只读，避免无谓 403）
          if (this.canManage && !this.examPw) {
            this.loadExamPw()
          }
        }, () => {
          this.loading = false
        })
      },
      reload () {
        this.page = 1
        this.load()
        if (this.canManage) this.loadExamPw()
      },
      // ── 考试密码重置 ─────────────────────────────────────────────
      buildExamPassword (username) {
        const rule = this.pwForm.rule
        let prefix
        if (rule === 'sid4') {
          prefix = username.slice(-4)
        } else if (rule === 'sid6') {
          prefix = username.slice(-6)
        } else if (rule === 'sid') {
          prefix = username
        } else {
          const parts = {sid: username, sid4: username.slice(-4), sid6: username.slice(-6)}
          prefix = (this.pwForm.template || '').replace(/\{(sid6|sid4|sid)\}/g,
            (m, key) => parts[key])
        }
        return prefix + (this.pwForm.suffix || '')
      },
      applyExamPw (status, force) {
        if (!status) return
        const dirty = this.pwFormInit && this.pwFormChanged
        this.examPw = status
        if (force || !dirty) {
          const p = status.policy || {}
          this.pwForm = {
            enabled: !!p.enabled,
            delay_minutes: Number(p.delay_minutes) || 0,
            rule: p.rule || 'sid4',
            template: p.template || '',
            suffix: p.suffix || 'xmuExam'
          }
          this.pwFormInit = true
        }
      },
      loadExamPw (silent = false) {
        if (!silent) this.examPwLoading = true
        api.getExamPassword(this.contestId).then(res => {
          this.examPwLoading = false
          this.applyExamPw(res.data.data, false)
        }, () => {
          this.examPwLoading = false
        })
      },
      saveExamPw () {
        this.pwSaving = true
        api.saveExamPassword({
          contest_id: this.contestId,
          enabled: !!this.pwForm.enabled,
          delay_minutes: this.pwForm.delay_minutes,
          rule: this.pwForm.rule,
          template: this.pwForm.template || '',
          suffix: this.pwForm.suffix
        }).then(res => {
          this.pwSaving = false
          this.applyExamPw(res.data.data, true)
        }, () => {
          this.pwSaving = false
        })
      },
      resetExamPwNow () {
        if (!this.examPw || !this.examPw.can_reset) return
        const n = this.examPw.roster_count
        this.$confirm(
          '将立即把本场考试名单内 ' + n + ' 名学生的密码重置为当前规则生成的考试密码' +
          '（管理员/停用账号会自动跳过）。已登录的学生不会被踢下线。确定继续？',
          '确认立即重置考试密码',
          {type: 'warning', confirmButtonText: '立即重置', cancelButtonText: '取消'}
        ).then(() => {
          this.pwActing = 'reset'
          api.resetExamPassword(this.contestId).then(res => {
            this.pwActing = ''
            const payload = res.data.data || {}
            this.applyExamPw(payload.status, true)
            this.$message({
              message: '已重置 ' + ((payload.result && payload.result.reset_count) || 0) + ' 人',
              type: 'success'
            })
          }, () => {
            this.pwActing = ''
          })
        }).catch(() => {})
      },
      restoreExamPwNow () {
        if (!this.examPw || !this.examPw.can_restore) return
        this.$confirm(
          '将立即把本场考试的考试密码还原为学生的原密码，并关闭「开考后自动重置」' +
          '（否则自动任务会再次重置）。确定继续？',
          '确认立即还原考试密码',
          {type: 'warning', confirmButtonText: '立即还原', cancelButtonText: '取消'}
        ).then(() => {
          this.pwActing = 'restore'
          api.restoreExamPassword(this.contestId).then(res => {
            this.pwActing = ''
            const payload = res.data.data || {}
            this.applyExamPw(payload.status, true)
            this.$message({
              message: '已还原 ' + ((payload.result && payload.result.restored) || 0) + ' 人',
              type: 'success'
            })
          }, () => {
            this.pwActing = ''
          })
        }).catch(() => {})
      },
      exportExamPw () {
        utils.downloadFile('/admin/exam_password/export?contest_id=' +
          encodeURIComponent(this.contestId))
      },
      onSizeChange (size) {
        this.limit = size
        this.page = 1
        this.load()
      },
      filterBy (value) {
        this.keyword = value
        this.statusFilter = ''
        this.page = 1
        this.load()
      },
      exportXlsx () {
        const params = [
          'contest_id=' + encodeURIComponent(this.contestId),
          'download=1',
          'sort=' + encodeURIComponent(this.sort)
        ]
        if (this.keyword.trim()) {
          params.push('keyword=' + encodeURIComponent(this.keyword.trim()))
        }
        if (this.classFilter) {
          params.push('class_id=' + encodeURIComponent(this.classFilter))
        }
        if (this.statusFilter) {
          params.push('status=' + encodeURIComponent(this.statusFilter))
        }
        utils.downloadFile('/admin/exam_dashboard?' + params.join('&'))
      },
      goEdit () {
        if (!this.canManage) return
        this.$router.push({name: 'edit-contest', params: {contestId: this.contestId}})
      },
      classOptionLabel (c, withCount = true) {
        const teacher = c.teacher_real_name || c.teacher_username || ''
        const base = teacher ? (teacher + ' · ' + c.name) : c.name
        return withCount ? base + '（' + (c.roster_count || 0) + '人）' : base
      },
      statusText (status) {
        return {
          not_started: '未进入',
          entered: '已进入未提交',
          submitted: '已提交'
        }[status] || status
      },
      statusType (status) {
        return {
          not_started: 'info',
          entered: 'warning',
          submitted: 'success'
        }[status] || ''
      },
      ipChanged (row) {
        return row.ip_changed ||
          Boolean(row.first_ip && row.last_ip && row.first_ip !== row.last_ip)
      },
      showArrow (row) {
        return Boolean(row.first_ip && row.last_ip && row.first_ip !== row.last_ip)
      },
      ipTitle (row) {
        const ips = row.ip_list || []
        return ips.length ? ips.join(' / ') : ''
      },
      sharedText (row) {
        return (row.shared_ip_with || [])
          .map(s => `${s.real_name || s.username}（${s.ip}）`)
          .join('，')
      },
      sharedUsers (item) {
        return (item.users || [])
          .map(u => `${u.real_name || u.username}(${u.submission_count})`)
          .join(' / ')
      },
      fmtTime (value) {
        return value ? time.utcToLocal(value, 'MM-DD HH:mm:ss') : '—'
      },
      fmtElapsed (seconds) {
        if (seconds === null || seconds === undefined) return '—'
        return (Number(seconds) / 60).toFixed(1) + ' 分钟'
      }
    }
  }
</script>

<style scoped>
.board-title { color: #909399; font-size: 14px; font-weight: 400; }
.board-toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
.class-teacher { color: #909399; font-size: 12px; }
.grow { flex: 1; }
.exam-pw-box {
  border: 1px solid #d9ecff;
  background: #f5faff;
  border-radius: 6px;
  padding: 12px 14px;
  margin-bottom: 14px;
}
.exam-pw-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.exam-pw-title { font-weight: 600; color: #1f4e79; font-size: 14px; }
.exam-pw-batch-text { color: #606266; font-size: 12px; }
.exam-pw-desc { color: #606266; font-size: 12px; margin: 6px 0 10px; line-height: 1.7; }
.exam-pw-desc code, .exam-pw-preview code {
  background: #eef5ff;
  border: 1px solid #d9ecff;
  border-radius: 3px;
  padding: 1px 5px;
  color: #1f4e79;
  font-family: Menlo, Consolas, monospace;
}
.exam-pw-form { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
.exam-pw-label { font-size: 12px; color: #606266; }
.exam-pw-preview { font-size: 12px; color: #606266; margin-bottom: 8px; }
.exam-pw-trigger { margin-left: 12px; color: #909399; }
.exam-pw-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.stat-row { display: flex; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.stat-card {
  flex: 1 1 110px;
  min-width: 96px;
  padding: 12px 12px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fafbfc;
  text-align: center;
}
.stat-card b { display: block; font-size: 22px; color: #1f4e79; line-height: 1.3; }
.stat-card span { color: #909399; font-size: 12px; }
.stat-card.stat-warn { border-color: #fbc4c4; background: #fef0f0; }
.stat-card.stat-warn b { color: #f56c6c; }
.anomaly-box {
  border: 1px solid #faecd8;
  background: #fdf6ec;
  border-radius: 6px;
  padding: 10px 12px;
  margin-bottom: 14px;
}
.anomaly-title { font-weight: 600; color: #e6a23c; margin-bottom: 6px; }
.anomaly-tip { font-weight: 400; color: #909399; font-size: 12px; }
.anomaly-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 4px; }
.anomaly-label { font-size: 12px; color: #606266; min-width: 68px; }
.clickable-tag { cursor: pointer; }
.ip-text { font-family: Menlo, Consolas, monospace; font-size: 12px; }
.ip-arrow { color: #c0c4cc; margin: 0 4px; }
.ip-changed { color: #e6a23c; font-weight: 600; }
.ip-muted { color: #c0c4cc; }
.board-pager { margin-top: 10px; text-align: right; }
</style>
