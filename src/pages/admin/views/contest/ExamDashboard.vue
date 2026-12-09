<template>
  <div class="view">
    <Panel>
      <template slot="title">
        考试看板
        <span v-if="data.contest && data.contest.title" class="board-title">· {{ data.contest.title }}</span>
      </template>
      <div class="board-toolbar">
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
        <el-button size="small" @click="goEdit">编辑考试</el-button>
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
        statusFilter: '',
        sort: 'score',
        page: 1,
        limit: 50,
        loading: false,
        autoRefresh: true,
        timer: null,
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
          total: 0
        }
      }
    },
    computed: {
      anomalies () {
        return this.data.anomalies || {ip_changed: [], shared_ips: [], outsiders: []}
      },
      hasAnomalies () {
        const a = this.anomalies
        return (a.ip_changed && a.ip_changed.length) ||
          (a.shared_ips && a.shared_ips.length) ||
          (a.outsiders && a.outsiders.length)
      }
    },
    mounted () {
      this.load()
      this.timer = setInterval(() => {
        if (this.autoRefresh) this.load(true)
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
        }, () => {
          this.loading = false
        })
      },
      reload () {
        this.page = 1
        this.load()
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
        if (this.statusFilter) {
          params.push('status=' + encodeURIComponent(this.statusFilter))
        }
        utils.downloadFile('/admin/exam_dashboard?' + params.join('&'))
      },
      goEdit () {
        this.$router.push({name: 'edit-contest', params: {contestId: this.contestId}})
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
.grow { flex: 1; }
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
