<template>
  <Row type="flex" justify="space-around">
    <Col :span="20" id="status">
      <Alert :type="status.type" showIcon>
        <span class="title">{{$t('m.' + status.statusName.replace(/ /g, "_"))}}</span>
        <span class="title" v-if="isCE">[main.c:后面的两个数字分别表示错误代码所在的“行号”和“列号”]</span>
        <div slot="desc" class="content">
          <template v-if="isCE">
            <!--
            请选择出错信息的语言：
            <i-switch size="large" v-model="isCn">
                <span slot="open">中文</span>
                <span slot="close">English</span>
            </i-switch>
            <pre v-if="isCn">{{submission.statistic_info.err_info_cn}}</pre>
            <pre v-else>{{submission.statistic_info.err_info}}</pre>
            -->
            <pre>{{submission.statistic_info.err_info}}</pre>
          </template>
          <template v-else>
            <span>{{$t('m.Time')}}: {{submission.statistic_info.time_cost | submissionTime}}</span>
            <span>{{$t('m.Memory')}}: {{submission.statistic_info.memory_cost | submissionMemory}}</span>
            <span>{{$t('m.Lang')}}: {{submission.language}}</span>
            <span>{{$t('m.Author')}}: {{submission.username}}</span>
          </template>
        </div>
      </Alert>
    </Col>

    <!--后台返info就显示出来， 权限控制放后台 -->
    <Col v-if="submission.info && !isCE" :span="20">
      <Table stripe :loading="loading" :disabled-hover="true" :columns="columns" :data="submission.info.data"></Table>
    </Col>

    <Col :span="20">
      <Highlight :code="submission.code" :language="submission.language" :border-color="status.color"></Highlight>
    </Col>

    <!-- 算法助教分析：WA / Partial / Runtime Error 时显示，无报告则零影响 -->
    <Col v-if="coachReport" :span="20" style="margin-top: 18px;">
      <div style="background: var(--c-bg-card); border: 1px solid var(--c-border-strong); border-radius: 6px; padding: 20px 24px;">
        <div style="font-size: 18px; font-weight: 700; margin-bottom: 16px; color: var(--c-text-1); border-bottom: 2px solid var(--c-brand-tint); padding-bottom: 10px;">
          💡 算法助教分析
          <span v-if="coachReport.status === 'done'" style="background: var(--c-success-tint); color: var(--c-success); font-size: 12px; margin-left: 10px; padding: 2px 10px; border-radius: 10px;">已确认</span>
          <span v-if="coachReport.ac_after" style="background: var(--c-warning-tint); color: var(--c-warning); font-size: 12px; margin-left: 10px; padding: 2px 10px; border-radius: 10px;">🎉 已AC</span>
        </div>
        <!-- 报告 v2：定位 → 原代码 → 最小修改 / 为什么 / 自测 -->
        <template v-if="coachV2">
          <div v-if="coachV2.location" class="coach-section">
            <div class="coach-section-title">📍 {{ coachV2.locationTitle || '错误位置' }}</div>
            <div class="coach-text">{{ coachV2.location }}</div>
          </div>
          <div v-if="coachV2.original" class="coach-section">
            <div class="coach-section-title">❌ 原代码</div>
            <pre class="coach-original">{{ coachV2.original }}</pre>
          </div>
          <div v-if="coachV2.fix" class="coach-section">
            <div class="coach-section-title">✅ {{ coachV2.fixTitle || '修改' }}</div>
            <Highlight v-if="coachV2.fixIsCode" :code="coachV2.fix" :language="submission.language" border-color="var(--c-success)" />
            <div v-else class="coach-text">{{ coachV2.fix }}</div>
          </div>
          <div v-if="coachV2.why" class="coach-section">
            <div class="coach-section-title">🧠 为什么</div>
            <div class="coach-text">{{ coachV2.why }}</div>
          </div>
          <div v-if="coachV2.test" class="coach-section">
            <div class="coach-section-title">🧪 自测</div>
            <div class="coach-text">{{ coachV2.test }}</div>
          </div>
          <div v-if="coachReport.common_pitfall" class="coach-section">
            <div class="coach-section-title">🏷 常见陷阱</div>
            <div class="coach-text">{{ coachReport.common_pitfall }}</div>
          </div>
        </template>

        <!-- 旧报告：保持原来的三段纯文本 -->
        <template v-else>
          <div v-if="coachReport.code_analysis" style="margin-bottom: 14px; background: var(--c-bg-soft); border-radius: 4px; padding: 14px 16px;">
            <div style="font-weight: 700; color: var(--c-text-1); margin-bottom: 8px; font-size: 15px;">📋 代码分析</div>
            <div style="white-space: pre-wrap; color: var(--c-text-1); line-height: 1.8; font-size: 15px;">{{coachReport.code_analysis}}</div>
          </div>
          <div v-if="coachReport.hints" style="margin-bottom: 14px; background: var(--c-bg-soft); border-radius: 4px; padding: 14px 16px;">
            <div style="font-weight: 700; color: var(--c-text-1); margin-bottom: 8px; font-size: 15px;">💡 改进提示</div>
            <div style="white-space: pre-wrap; color: var(--c-text-1); line-height: 1.8; font-size: 15px;">{{coachReport.hints}}</div>
          </div>
          <div v-if="coachReport.common_pitfall" style="margin-bottom: 14px; background: var(--c-bg-soft); border-radius: 4px; padding: 14px 16px;">
            <div style="font-weight: 700; color: var(--c-text-1); margin-bottom: 8px; font-size: 15px;">⚠️ 常见陷阱</div>
            <div style="white-space: pre-wrap; color: var(--c-text-1); line-height: 1.8; font-size: 15px;">{{coachReport.common_pitfall}}</div>
          </div>
        </template>
        <!-- Feedback buttons -->
        <div v-if="!fbSubmitted" style="margin-top: 18px; padding-top: 16px; border-top: 2px solid var(--c-border);">
          <div style="font-size: 15px; color: var(--c-text-2); margin-bottom: 10px; font-weight: 500;">💬 这个分析对你有帮助吗？</div>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <Button type="success" ghost @click="submitCoachFeedback('like')" :loading="fbLoading" style="border-width: 2px;">👍 有帮助</Button>
            <Button type="error" ghost @click="submitCoachFeedback('dislike')" :loading="fbLoading" style="border-width: 2px;">👎 有错误</Button>
          </div>
        </div>
        <div v-else style="margin-top: 18px; padding-top: 16px; border-top: 2px solid var(--c-border); color: var(--c-success); font-size: 14px; font-weight: 500;">
          {{ fbMsg }}
        </div>
      </div>
    </Col>

    <Col v-if="submission.can_unshare" :span="20">
      <div id="share-btn">
        <Button v-if="submission.shared"
                type="warning" size="large" @click="shareSubmission(false)">
          {{$t('m.UnShare')}}
        </Button>
        <Button v-else
                type="primary" size="large" @click="shareSubmission(true)">
          {{$t('m.Share')}}
        </Button>
      </div>
    </Col>
  </Row>

</template>

<script>
  import api from '@oj/api'
  import {JUDGE_STATUS} from '@/utils/constants'
  import utils from '@/utils/utils'
  import Highlight from '@/pages/oj/components/Highlight'
  import axios from 'axios'

  export default {
    name: 'submissionDetails',
    components: {
      Highlight
    },
    data () {
      return {
        isCn: true,
        coachReport: null,
        fbSubmitted: false,
        fbLoading: false,
        fbMsg: '',
        columns: [
          {
            title: this.$i18n.t('m.ID'),
            align: 'center',
            type: 'index'
          },
          {
            title: this.$i18n.t('m.Status'),
            align: 'center',
            render: (h, params) => {
              return h('Tag', {
                props: {
                  color: JUDGE_STATUS[params.row.result].color
                }
              }, this.$i18n.t('m.' + JUDGE_STATUS[params.row.result].name.replace(/ /g, '_')))
            }
          },
          {
            title: this.$i18n.t('m.Memory'),
            align: 'center',
            render: (h, params) => {
              return h('span', utils.submissionMemoryFormat(params.row.memory))
            }
          },
          {
            title: this.$i18n.t('m.Time'),
            align: 'center',
            render: (h, params) => {
              return h('span', utils.submissionTimeFormat(params.row.cpu_time))
            }
          }
        ],
        submission: {
          result: '0',
          code: '',
          info: {
            data: []
          },
          statistic_info: {
            time_cost: '',
            memory_cost: ''
          }
        },
        isConcat: false,
        loading: false
      }
    },
    mounted () {
      this.getSubmission()
    },
    methods: {
      getSubmission () {
        this.loading = true
        api.getSubmission(this.$route.params.id).then(res => {
          this.loading = false
          let data = res.data.data
          if (data.info && data.info.data && !this.isConcat) {
            // score exist means the submission is OI problem submission
            if (data.info.data[0].score !== undefined) {
              this.isConcat = true
              const scoreColumn = {
                title: this.$i18n.t('m.Score'),
                align: 'center',
                key: 'score'
              }
              this.columns.push(scoreColumn)
              this.loadingTable = false
            }
            if (this.isAdminRole) {
              this.isConcat = true
              const adminColumn = [
                {
                  title: this.$i18n.t('m.Real_Time'),
                  align: 'center',
                  render: (h, params) => {
                    return h('span', utils.submissionTimeFormat(params.row.real_time))
                  }
                },
                {
                  title: this.$i18n.t('m.Signal'),
                  align: 'center',
                  key: 'signal'
                }
              ]
              this.columns = this.columns.concat(adminColumn)
            }
          }
          this.submission = data
          // WA (-1)、Partial Accepted (8) 或 Runtime Error (4) 时获取助教分析，非阻塞
          if ((data.result === -1 || data.result === 8 || data.result === 4) &&
            data.problem && !data.contest_is_exam) {
            this.fetchCoachReport(data.username, data.problem)
          }
        }, () => {
          this.loading = false
        })
      },
      fetchCoachReport (username, problemId) {
        axios.get('/coach/reports/' + username + '/' + problemId, {baseURL: '', timeout: 5000})
          .then(res => {
            console.log('Coach report loaded:', res.data)
            if (res.data && res.data.code_analysis) {
              this.coachReport = res.data
              console.log('Coach report set to component data')
              // Mark as viewed (non-blocking, fire-and-forget)
              axios.post('/coach/reports/' + username + '/' + problemId + '/viewed', {}, {baseURL: '', timeout: 3000})
                .then(() => console.log('Coach report view tracked'))
                .catch(() => {})
            }
          })
          .catch(() => {
            // 无报告或请求失败 → 不显示，零影响
            this.coachReport = null
          })
      },
      // 报告 v2 文本按行首 emoji 切成小节：📍 错误位置 / ❌ 原代码 / ✅ 修改 ...
      splitCoachSections (text) {
        const sections = {}
        const markerRe = /^\s*(📍|❌|✅|🧠|🧪)\s*(.*)$/
        let current = null
        const lines = (text || '').split('\n')
        lines.forEach(line => {
          const m = line.match(markerRe)
          if (m) {
            current = m[1]
            sections[current] = {title: m[2].trim(), body: []}
          } else if (current) {
            sections[current].body.push(line)
          }
        })
        Object.keys(sections).forEach(k => {
          sections[k].body = sections[k].body.join('\n').replace(/^\n+|\n+$/g, '')
        })
        return sections
      },
      // 后端在 FIX 代码前统一加了 3 个空格；还原成可高亮的代码
      stripCoachIndent (text) {
        return (text || '').split('\n').map(line => {
          return line.indexOf('   ') === 0 ? line.slice(3) : line
        }).join('\n')
      },
      submitCoachFeedback (type) {
        if (this.fbSubmitted) return
        this.fbLoading = true
        const username = this.submission.username
        const problemId = this.submission.problem
        axios.post('/coach/reports/' + username + '/' + problemId + '/feedback',
          { feedback: type },
          { baseURL: '', timeout: 5000, headers: { 'Content-Type': 'application/json' } }
        )
          .then(res => {
            this.fbLoading = false
            if (res.data && res.data.ok) {
              this.fbSubmitted = true
              this.fbMsg = type === 'like' ? '✓ 感谢反馈！' : '✓ 感谢反馈，我们会改进！'
            }
          })
          .catch(() => {
            this.fbLoading = false
            this.$Message.warning('反馈提交失败，请重试')
          })
      },
      shareSubmission (shared) {
        let data = {id: this.submission.id, shared: shared}
        api.updateSubmission(data).then(res => {
          this.getSubmission()
          this.$success(this.$i18n.t('m.Succeeded'))
        }, () => {
        })
      }
    },
    computed: {
      // 新报告（v2）才拆小节；没有 📍 的旧报告返回 null，走原来的纯文本渲染
      coachV2 () {
        const report = this.coachReport
        if (!report) return null
        const codeAnalysis = report.code_analysis || ''
        if (!/(^|\n)\s*📍/.test(codeAnalysis)) return null
        const ca = this.splitCoachSections(codeAnalysis)
        const hints = this.splitCoachSections(report.hints || '')
        const fixSection = ca['✅']
        const fixTitle = fixSection ? fixSection.title : ''
        const fix = fixSection ? this.stripCoachIndent(fixSection.body) : ''
        return {
          location: ca['📍'] ? ca['📍'].body : '',
          locationTitle: ca['📍'] ? ca['📍'].title : '',
          original: ca['❌'] ? ca['❌'].body : '',
          fix: fix,
          fixTitle: fixTitle,
          // “修改思路”是文字说明，不交给 highlight.js；最小修改/正确代码才是代码
          fixIsCode: !!fix && !/思路/.test(fixTitle),
          why: hints['🧠'] ? hints['🧠'].body : '',
          test: hints['🧪'] ? hints['🧪'].body : ''
        }
      },
      status () {
        return {
          type: JUDGE_STATUS[this.submission.result].type,
          statusName: JUDGE_STATUS[this.submission.result].name,
          color: JUDGE_STATUS[this.submission.result].color
        }
      },
      isCE () {
        return this.submission.result === -2
      },
      isAdminRole () {
        return this.$store.getters.isAdminRole
      }
    }
  }
</script>

<style scoped lang="less">
  .coach-section {
    margin-bottom: 14px;
    background: var(--c-bg-soft);
    border-radius: 4px;
    padding: 14px 16px;
  }

  .coach-section-title {
    font-weight: 700;
    color: var(--c-text-1);
    margin-bottom: 8px;
    font-size: 15px;
  }

  .coach-text {
    white-space: pre-wrap;
    color: var(--c-text-1);
    line-height: 1.8;
    font-size: 15px;
  }

  .coach-original {
    margin: 0;
    padding: 12px 14px;
    border-radius: 4px;
    border-left: 3px solid var(--c-error);
    background: var(--c-hl-bg);
    color: var(--c-hl-fg);
    font-family: Menlo, Monaco, Consolas, 'Courier New', monospace;
    font-size: 13px;
    line-height: 1.6;
    overflow-x: auto;
    white-space: pre;
  }

  #status {
    .title {
      font-size: 20px;
    }
    .content {
      margin-top: 10px;
      font-size: 14px;
      span {
        margin-right: 10px;
      }
      pre {
        white-space: pre-wrap;
        word-wrap: break-word;
        word-break: break-all;
      }
    }
  }

  .admin-info {
    margin: 5px 0;
    &-content {
      font-size: 16px;
      padding: 10px;
    }
  }

  #share-btn {
    float: right;
    margin-top: 5px;
    margin-right: 10px;
  }

  pre {
    border: none;
    background: none;
  }
</style>
