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
          placeholder="搜索学号/姓名"
          style="width: 240px"
          @keyup.enter.native="reload"
          @clear="reload">
        </el-input>
        <el-button size="small" icon="el-icon-refresh" @click="reload">刷新</el-button>
        <el-switch v-model="autoRefresh" active-text="自动刷新（15 秒）"></el-switch>
        <span class="grow"></span>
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
        <div class="stat-card"><b>{{ data.summary.ac_users }}</b><span>有 AC</span></div>
        <div class="stat-card"><b>{{ data.summary.avg_score }}</b><span>平均总分</span></div>
      </div>

      <el-table
        v-loading="loading"
        :data="data.rows"
        size="small"
        border
        style="width: 100%"
        empty-text="暂无名单学生">
        <el-table-column prop="username" label="学号 / 用户名" min-width="160"></el-table-column>
        <el-table-column prop="real_name" label="姓名" min-width="120">
          <template slot-scope="scope">{{ scope.row.real_name || '—' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template slot-scope="scope">
            <el-tag size="small" :type="statusType(scope.row.status)">{{ statusText(scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="submission_count" label="提交数" width="90" align="center"></el-table-column>
        <el-table-column prop="accepted_count" label="AC 数" width="90" align="center"></el-table-column>
        <el-table-column prop="total_score" label="总分" width="90" align="center"></el-table-column>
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
  import api from '../../api'
  import time from '@/utils/time'

  export default {
    name: 'ExamDashboard',
    data () {
      return {
        contestId: this.$route.params.contestId,
        keyword: '',
        page: 1,
        limit: 50,
        loading: false,
        autoRefresh: true,
        timer: null,
        data: {
          contest: {},
          exam_global: false,
          roster_configured: true,
          summary: {total: 0, entered: 0, submitted: 0, ac_users: 0, avg_score: 0},
          rows: [],
          total: 0
        }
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
          page: this.page,
          limit: this.limit
        }).then(res => {
          this.loading = false
          this.data = res.data.data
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
      goEdit () {
        this.$router.push({name: 'edit-contest', params: {contestId: this.contestId}})
      },
      statusText (status) {
        return {not_started: '未进入', entered: '已进入', submitted: '已提交'}[status] || status
      },
      statusType (status) {
        return {not_started: 'info', entered: 'warning', submitted: 'success'}[status] || ''
      },
      fmtTime (value) {
        return value ? time.utcToLocal(value, 'MM-DD HH:mm:ss') : '—'
      }
    }
  }
</script>

<style scoped>
.board-title { color: #909399; font-size: 14px; font-weight: 400; }
.board-toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.grow { flex: 1; }
.stat-row { display: flex; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.stat-card {
  flex: 1 1 140px;
  min-width: 120px;
  padding: 14px 16px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fafbfc;
  text-align: center;
}
.stat-card b { display: block; font-size: 24px; color: #1f4e79; line-height: 1.3; }
.stat-card span { color: #909399; font-size: 12px; }
.board-pager { margin-top: 10px; text-align: right; }
</style>
