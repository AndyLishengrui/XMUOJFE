<template>
  <div class="flex-container problem-page" :class="{'is-split': isSplitView}">
    <div id="problem-main">
      <div class="workspace-bar">
        <div class="ws-group nav-group" v-if="navIndex !== -1">
          <Tooltip :content="prevProblemId ? '上一题（Alt+P）· ' + prevProblemId : '已是第一题'" placement="bottom">
            <button type="button" class="ws-btn nav-text-btn"
                    :class="{'is-disabled': !prevProblemId}" @click="goPrevProblem">
              <Icon type="ios-arrow-back"></Icon>
              <span>上一题</span>
            </button>
          </Tooltip>
          <span class="nav-pos">{{ navIndex + 1 }}/{{ navProblemIds.length }}</span>
          <Tooltip :content="nextProblemId ? '下一题（Alt+N）· ' + nextProblemId : '已是最后一题'" placement="bottom">
            <button type="button" class="ws-btn nav-text-btn"
                    :class="{'is-disabled': !nextProblemId}" @click="goNextProblem">
              <span>下一题</span>
              <Icon type="ios-arrow-forward"></Icon>
            </button>
          </Tooltip>
        </div>
        <span class="ws-sep" v-if="navIndex !== -1"></span>

        <span class="workspace-label"><Icon type="ios-browsers-outline"></Icon>工作区</span>

        <div class="ws-group">
          <Tooltip content="上下视图" placement="bottom">
            <button type="button" class="ws-btn" :class="{'is-active': viewMode === 'stack'}"
                    @click="onViewModeChange('stack')">
              <Icon type="ios-list-outline"></Icon>
            </button>
          </Tooltip>
          <Tooltip content="左右视图" placement="bottom">
            <button type="button" class="ws-btn" :class="{'is-active': viewMode === 'split'}"
                    @click="onViewModeChange('split')">
              <Icon type="ios-grid-view-outline"></Icon>
            </button>
          </Tooltip>
        </div>

        <span class="ws-sep"></span>

        <div class="ws-group">
          <Tooltip :content="showStatement ? '隐藏题面' : '显示题面'" placement="bottom">
            <button type="button" class="ws-btn"
                    :class="{'is-active': showStatement, 'is-off': !showStatement}"
                    @click="togglePane('statement')">
              <Icon type="ios-book-outline"></Icon>
            </button>
          </Tooltip>
          <Tooltip :content="showCode ? '隐藏代码' : '显示代码'" placement="bottom">
            <button type="button" class="ws-btn"
                    :class="{'is-active': showCode, 'is-off': !showCode}"
                    @click="togglePane('code')">
              <Icon type="code-working"></Icon>
            </button>
          </Tooltip>
          <Tooltip :content="showInfo ? '隐藏右侧信息' : '显示右侧信息'" placement="bottom">
            <button type="button" class="ws-btn"
                    :class="{'is-active': showInfo, 'is-off': !showInfo}"
                    @click="togglePane('info')">
              <Icon type="information-circled"></Icon>
            </button>
          </Tooltip>
        </div>
      </div>

      <div class="problem-panes">
      <div class="statement-pane" v-show="showStatement" :style="statementPaneStyle">
      <!--problem main-->
      <Panel :padding="40" shadow>
        <div slot="title">{{problem.title}}</div>
        <div id="problem-content" class="markdown-body" v-katex>
          <p class="title">{{$t('m.Description')}}</p>
          <p class="content" v-html=problem.description></p>
          <!-- {{$t('m.music')}} -->
          <p class="title">{{$t('m.Input')}} <span v-if="problem.io_mode.io_mode=='File IO'">({{$t('m.FromFile')}}: {{ problem.io_mode.input }})</span></p>
          <p class="content" v-html=problem.input_description></p>

          <p class="title">{{$t('m.Output')}} <span v-if="problem.io_mode.io_mode=='File IO'">({{$t('m.ToFile')}}: {{ problem.io_mode.output }})</span></p>
          <p class="content" v-html=problem.output_description></p>

          <div v-for="(sample, index) of problem.samples" :key="index">
            <div class="flex-container sample">
              <div class="sample-input">
                <p class="title">{{$t('m.Sample_Input')}} {{index + 1}}
                  <a class="copy"
                     v-clipboard:copy="sample.input"
                     v-clipboard:success="onCopy"
                     v-clipboard:error="onCopyError">
                    <Icon type="clipboard"></Icon>
                  </a>
                </p>
                <pre>{{sample.input}}</pre>
              </div>
              <div class="sample-output">
                <p class="title">{{$t('m.Sample_Output')}} {{index + 1}}</p>
                <pre>{{sample.output}}</pre>
              </div>
            </div>
          </div>

          <div v-if="problem.hint">
            <p class="title">{{$t('m.Hint')}}</p>
            <Card dis-hover>
              <div class="content" v-html=problem.hint></div>
            </Card>
          </div>

          <div v-if="problem.source">
            <p class="title">{{$t('m.Source')}}</p>
            <p class="content">{{problem.source}}</p>
          </div>

          <div v-if="problem.can_download_test_case">
            <p class="title" key="info1">{{$t('m.TestCase_Download_Title')}}</p>
            <p class="content" key="info2">{{$t('m.TestCase_Download_Description')}}
              <Button type="ghost" @click="downloadTestCase(problem.id)">{{$t('m.TestCase_Download_Button')}}</Button>
            </p>
          </div>

        </div>
      </Panel>
      <!--problem main end-->
      </div>

      <div class="pane-splitter" v-if="canResizePanes"
           title="拖动调整宽度，双击恢复默认"
           @mousedown.prevent="startResize"
           @dblclick="resetSplit">
        <span class="pane-splitter-grip"></span>
      </div>

      <div class="code-pane" v-show="showCode">
      <Card :padding="20" id="submit-code" dis-hover>
        <MonacoEditor :value.sync="code"
                      :languages="problem.languages"
                      :language="language"
                      :theme="theme"
                      :enableTemplates="enableTemplates"
                      @resetCode="onResetToTemplate"
                      @changeTheme="onChangeTheme"
                      @changeLang="onChangeLang"
                      @debug="onDebug"
                      @submit="submitCode"
                      @save="onSaveCode"></MonacoEditor>

        <!-- Debug Panel -->
        <div class="debug-panel-section">
          <div class="debug-input-area">
            <span class="debug-label">输入</span>
            <Input v-model="debugInput" type="textarea" :rows="3" placeholder="输入测试数据（默认使用题目样例）" />
          </div>
          <!-- Debug Results -->
          <div v-if="debugResult" class="debug-results-panel">
            <div class="debug-results-header">
              <Icon type="ios-play" size="16" />
              <span>运行结果</span>
              <span class="debug-meta-inline">{{ debugResult.time_cost }}ms</span>
            </div>
            <div class="debug-results-body">
              <pre class="debug-io">{{ debugResult.output }}</pre>
            </div>
          </div>
        </div>

        <!-- Test Results Panel -->
        <div v-if="testResults.length" class="test-results-panel">
          <div class="test-results-header">
            <Icon type="ios-checkmark" size="18" />
            <span>样例测试结果</span>
          </div>
          <div class="test-results-body">
            <div v-for="(result, index) in testResults" :key="index" class="test-result-item">
              <div class="test-result-status" :class="{ 'ac': result.passed, 'wa': !result.passed }">
                {{ result.passed ? 'AC' : 'WA' }}
              </div>
              <div class="test-result-content">
                <div class="test-result-label">样例 {{ index + 1 }}</div>
                <div v-if="!result.passed" class="test-result-diff">
                  <div class="diff-item">
                    <span class="diff-label">期望:</span>
                    <pre class="diff-value expected">{{ result.expected }}</pre>
                  </div>
                  <div class="diff-item">
                    <span class="diff-label">实际:</span>
                    <pre class="diff-value actual">{{ result.actual }}</pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Submit Status -->
        <Row type="flex" justify="space-between" style="margin-top: 15px">
          <Col :span="10">
            <div class="status" v-if="statusVisible">
              <template v-if="!this.contestID || (this.contestID && OIContestRealTimePermission)">
                <span>{{$t('m.Status')}}</span>
                <Tag type="dot" :color="submissionStatus.color" @click.native="handleRoute('/status/'+submissionId)">
                  {{$t('m.' + submissionStatus.text.replace(/ /g, "_"))}}
                </Tag>
                <Button v-if="Number(result.result) === 0 && nextProblemId" type="primary" size="small"
                        style="margin-left: 8px" @click="goNextProblem">
                  下一题 <Icon type="ios-arrow-forward"></Icon>
                </Button>
                <span> [ <Icon type="arrow-left-a"></Icon> 点击左侧按钮，查看详情 ]</span>
              </template>
              <template v-else-if="this.contestID && !OIContestRealTimePermission">
                <Alert type="success" show-icon>
                  {{$t('m.Submitted_successfully')}}
                  <a style="margin-left: 8px;" @click="handleRoute(submissionRoute)">查看我的提交</a>
                </Alert>
              </template>
            </div>
            <div v-else-if="problem.my_status === 0">
              <Alert type="success" show-icon>
                {{$t('m.You_have_solved_the_problem')}}
                <Button v-if="nextProblemId" type="success" size="small"
                        style="margin-left: 8px" @click="goNextProblem">
                  下一题 <Icon type="ios-arrow-forward"></Icon>
                </Button>
              </Alert>
            </div>
            <div v-else-if="this.contestID && !OIContestRealTimePermission && submissionExists">
              <Alert type="success" show-icon>
                {{$t('m.You_have_submitted_a_solution')}}
                <a style="margin-left: 8px;" @click="handleRoute(submissionRoute)">查看我的提交</a>
              </Alert>
            </div>
            <div v-if="contestEnded">
              <Alert type="warning" show-icon>{{$t('m.Contest_has_ended')}}</Alert>
            </div>
          </Col>

          <Col :span="12">
            <template v-if="captchaRequired">
              <div class="captcha-container">
                <Tooltip v-if="captchaRequired" content="Click to refresh" placement="top">
                  <img :src="captchaSrc" @click="getCaptchaSrc"/>
                </Tooltip>
                <Input v-model="captchaCode" class="captcha-code"/>
              </div>
            </template>
            <div class="fl-right">
              <Button type="primary" icon="play" @click="onDebug()"
                      :disabled="problemSubmitDisabled || submitted"
                      style="margin-right: 8px">
                调试代码
              </Button>
              <Button type="warning" icon="edit" :loading="submitting" @click="submitCode"
                      :disabled="problemSubmitDisabled || submitted">
                <span v-if="submitting">{{$t('m.Submitting')}}</span>
                <span v-else>提交代码</span>
              </Button>
            </div>
          </Col>
        </Row>
      </Card>
      </div>
      </div>
    </div>

    <div id="right-column" v-show="showInfo">
      <VerticalMenu @on-click="handleRoute">
        <template v-if="this.contestID">
          <VerticalMenu-item :route="{name: 'contest-problem-list', params: {contestID: contestID}}">
            <Icon type="ios-photos"></Icon>
            {{$t('m.Problems')}}
          </VerticalMenu-item>

          <VerticalMenu-item :route="{name: 'contest-announcement-list', params: {contestID: contestID}}">
            <Icon type="chatbubble-working"></Icon>
            {{$t('m.Announcements')}}
          </VerticalMenu-item>
        </template>

          <VerticalMenu-item :route="submissionRoute">
          <Icon type="navicon-round"></Icon>
            {{ this.contestID && !OIContestRealTimePermission ? '我的提交' : $t('m.Submissions') }}
        </VerticalMenu-item>

        <template v-if="this.contestID">
          <VerticalMenu-item v-if="canViewContestRank && (!this.contestID || OIContestRealTimePermission)"
                             :route="{name: 'contest-rank', params: {contestID: contestID}}">
            <Icon type="stats-bars"></Icon>
            {{$t('m.Rankings')}}
          </VerticalMenu-item>
          <VerticalMenu-item :route="{name: 'contest-details', params: {contestID: contestID}}">
            <Icon type="home"></Icon>
            {{$t('m.View_Contest')}}
          </VerticalMenu-item>
        </template>
      </VerticalMenu>

      <Card id="info">
        <div slot="title" class="header">
          <Icon type="information-circled"></Icon>
          <span class="card-title">{{$t('m.Information')}}</span>
        </div>
        <ul>
          <li><p>ID</p>
            <p>{{problem._id}}</p></li>
          <li>
            <p>{{$t('m.Time_Limit')}}</p>
            <p>{{problem.time_limit}}MS</p></li>
          <li>
            <p>{{$t('m.Memory_Limit')}}</p>
            <p>{{problem.memory_limit}}MB</p></li>
          <li>
          <li>
            <p>{{$t('m.IOMode')}}</p>
            <p>{{problem.io_mode.io_mode}}</p>
          </li>
          <li>
            <p>{{$t('m.Created')}}</p>
            <p>{{problem.created_by.username}}</p></li>
          <li v-if="problem.difficulty">
            <p>{{$t('m.Level')}}</p>
            <p>{{$t('m.' + problem.difficulty)}}</p></li>
          <li v-if="problem.total_score">
            <p>{{$t('m.Score')}}</p>
            <p>{{problem.total_score}}</p>
          </li>
          <li>
            <p>{{$t('m.Tags')}}</p>
            <p>
              <Poptip trigger="hover" placement="left-end">
                <a>{{$t('m.Show')}}</a>
                <div slot="content">
                  <Tag v-for="tag in problem.tags" :key="tag">{{tag}}</Tag>
                </div>
              </Poptip>
            </p>
          </li>
        </ul>
      </Card>

      <Card id="pieChart" :padding="0" v-if="!this.contestID || OIContestRealTimePermission">
        <div slot="title">
          <Icon type="ios-analytics"></Icon>
          <span class="card-title">{{$t('m.Statistic')}}</span>
          <Button type="ghost" size="small" id="detail" @click="graphVisible = !graphVisible">{{$t('m.Details')}}</Button>
        </div>
        <div class="echarts">
          <ECharts :options="pie"></ECharts>
        </div>
      </Card>
    </div>

    <Modal v-model="graphVisible">
      <div id="pieChart-detail">
        <ECharts :options="largePie" :initOptions="largePieInitOpts"></ECharts>
      </div>
      <div slot="footer">
        <Button type="ghost" @click="graphVisible=false">{{$t('m.Close')}}</Button>
      </div>
    </Modal>
  </div>
</template>

<script>
  import {mapGetters, mapActions} from 'vuex'
  import {types} from '../../../../store'
  import MonacoEditor from '@oj/components/MonacoEditor.vue'
  import storage from '@/utils/storage'
  import {FormMixin} from '@oj/components/mixins'
  import {JUDGE_STATUS, CONTEST_STATUS, buildProblemCodeKey} from '@/utils/constants'
  import api from '@oj/api'
  import {pie, largePie} from './chartData'
  import utils from '@/utils/utils'
  import {siteScheme, defaultEditorTheme} from '@/utils/theme'

  // 只显示这些状态的图形占用
  const filtedStatus = ['-1', '-2', '0', '1', '2', '3', '4', '8']

  export default {
    name: 'Problem',
    components: {
      MonacoEditor
    },
    mixins: [FormMixin],
    data () {
      const savedRatio = storage.get('problem-split-ratio')
      const savedPanes = storage.get('problem-pane-visibility') || {}
      return {
        statusVisible: false,
        captchaRequired: false,
        graphVisible: false,
        submissionExists: false,
        captchaCode: '',
        captchaSrc: '',
        contestID: '',
        problemID: '',
        submitting: false,
        code: '',
        language: 'C++',
        // 编辑器主题默认跟着站点明暗走（暗色站点 → vs-dark）
        theme: defaultEditorTheme(),
        // 用户是否在编辑器里手动选过主题（选过就不再自动跟站点配色）
        editorThemePicked: false,
        // 打字时防抖存草稿用的定时器
        draftTimer: null,
        submissionId: '',
        submitted: false,
        testResults: [],
        runningTests: false,
        debugResult: null,
        debugInput: '',
        debugStatus: '',
        // 做题页布局：stack=上下（原样式） / split=左右横屏
        // 记在 localStorage，下次进来沿用上次的选择
        viewMode: storage.get('problem-view-mode') === 'split' ? 'split' : 'stack',
        // 左右分栏比例（题面宽度占比，20~80），以及三个面板的显隐
        splitRatio: (typeof savedRatio === 'number' && savedRatio >= 20 && savedRatio <= 80) ? savedRatio : 42,
        showStatement: savedPanes.statement !== false,
        showCode: savedPanes.code !== false,
        showInfo: savedPanes.info !== false,
        editorSettings: {
          theme: 'vs',
          fontSize: 14,
          tabSize: 4,
          keymap: 'standard',
          completion: 'basic'
        },
        result: {
          result: 9
        },
        problem: {
          title: '',
          description: '',
          hint: '',
          my_status: '',
          template: {},
          languages: [],
          created_by: {
            username: ''
          },
          tags: [],
          io_mode: {'io_mode': 'Standard IO'}
        },
        pie: pie,
        largePie: largePie,
        // echarts 无法获取隐藏dom的大小，需手动指定
        largePieInitOpts: {
          width: '500',
          height: '440'
        }
      }
    },
    beforeRouteEnter (to, from, next) {
      next(vm => {
        vm.applySavedDraft(to.params.problemID, to.params.contestID)
      })
    },
    mounted () {
      this.$store.commit(types.CHANGE_CONTEST_ITEM_VISIBLE, {menu: false})
      this.init()
      // 整页刷新 / F5 / 关标签页都**不会**触发路由的 beforeRouteLeave ⇒ 这里再兜一道，
      // 保证编辑器里的代码不会因为"刷一下"就没了。
      window.addEventListener('beforeunload', this.saveDraftNow)
      // 换配色已改成不刷新页面，编辑器主题靠这个事件自己跟（见 onSiteThemeChange）
      window.addEventListener('oj-theme-change', this.onSiteThemeChange)
      // Alt+N / Alt+P 上一题、下一题（捕获阶段拦住，避免 Monaco 吞掉或误输入）
      window.addEventListener('keydown', this.onNavKeydown, true)
    },
    beforeDestroy () {
      window.removeEventListener('beforeunload', this.saveDraftNow)
      window.removeEventListener('oj-theme-change', this.onSiteThemeChange)
      window.removeEventListener('keydown', this.onNavKeydown, true)
      if (this.draftTimer) {
        clearTimeout(this.draftTimer)
      }
    },
    methods: {
      ...mapActions(['changeDomTitle']),
      init () {
        this.$Loading.start()
        this.contestID = this.$route.params.contestID
        this.problemID = this.$route.params.problemID
        this.ensureNavProblems()
        let func = this.$route.name === 'problem-details' ? 'getProblem' : 'getContestProblem'
        api[func](this.problemID, this.contestID).then(res => {
          this.$Loading.finish()
          let problem = res.data.data
          this.changeDomTitle({title: problem.title})
          api.submissionExists(problem.id, this.contestID).then(res => {
            this.submissionExists = res.data.data
          })
          problem.languages = problem.languages.sort().filter(l => l !== 'Python2')
          this.problem = problem
          // Init debug input with first sample
          if (problem.samples && problem.samples.length) {
            this.debugInput = problem.samples[0].input || ''
          }
          if (problem.statistic_info) {
            this.changePie(problem)
          }

          // 在beforeRouteEnter中修改了, 说明本地有code，无需加载template
          if (this.code !== '') {
            return
          }
          // try to load problem template
          // Prefer C++ over C as default language
          const langs = this.problem.languages
          this.language = langs.includes('C++') ? 'C++' : langs[0]
          let template = this.problem.template
          if (template && template[this.language]) {
            this.code = template[this.language]
          }
        }, () => {
          this.$Loading.error()
        })
      },
      changePie (problemData) {
        // 只显示特定的一些状态
        for (let k in problemData.statistic_info) {
          if (filtedStatus.indexOf(k) === -1) {
            delete problemData.statistic_info[k]
          }
        }
        let acNum = problemData.accepted_number
        let data = [
          {name: this.$i18n.t('m.Short_Wrong_Answer'), value: problemData.submission_number - acNum},
          {name: this.$i18n.t('m.Short_Accepted'), value: acNum}
        ]
        this.pie.series[0].data = data
        this.pie.legend.data = [this.$i18n.t('m.Short_Accepted'), this.$i18n.t('m.Short_Wrong_Answer')]
        // 只把大图的AC selected下，这里需要做一下deepcopy
        let data2 = JSON.parse(JSON.stringify(data))
        data2[1].selected = true
        this.largePie.series[1].data = data2

        // 根据结果设置legend,没有提交过的legend不显示
        let legend = Object.keys(problemData.statistic_info).map(ele => this.$i18n.t(JUDGE_STATUS[ele].short))
        if (legend.length === 0) {
          legend.push(this.$i18n.t('m.Short_Accepted'), this.$i18n.t('m.Short_Wrong_Answer'))
        }
        this.largePie.legend.data = legend

        // 把ac的数据提取出来放在最后
        let acCount = problemData.statistic_info['0']
        delete problemData.statistic_info['0']

        let largePieData = []
        Object.keys(problemData.statistic_info).forEach(ele => {
          largePieData.push({name: this.$i18n.t(JUDGE_STATUS[ele].short), value: problemData.statistic_info[ele]})
        })
        largePieData.push({name: this.$i18n.t('m.Short_Accepted'), value: acCount})
        this.largePie.series[0].data = largePieData
      },
      handleRoute (route) {
        this.$router.push(route)
      },
      onChangeLang (newLang) {
        if (this.problem.template[newLang]) {
          if (this.code.trim() === '') {
            this.code = this.problem.template[newLang]
          }
        }
        this.language = newLang
      },
      onChangeTheme (newTheme) {
        this.theme = newTheme
        // 用户在编辑器里手动选过 ⇒ 以后换站点配色时不再自动跟（他可能就想要 High Contrast）
        this.editorThemePicked = true
      },
      // 站点配色变了（NavBar 调 applyTheme 后派发的事件）：编辑器主题跟着站点明暗走，
      // 除非用户自己选过。
      onSiteThemeChange () {
        if (!this.editorThemePicked) {
          this.theme = defaultEditorTheme()
        }
      },
      onViewModeChange (val) {
        this.viewMode = val
        storage.set('problem-view-mode', val)
      },
      // 题面 / 代码 / 右侧信息 三个面板的显隐（VS Code 式）
      togglePane (pane) {
        if (pane === 'statement') {
          this.showStatement = !this.showStatement
        } else if (pane === 'code') {
          this.showCode = !this.showCode
        } else if (pane === 'info') {
          this.showInfo = !this.showInfo
        }
        storage.set('problem-pane-visibility', {
          statement: this.showStatement,
          code: this.showCode,
          info: this.showInfo
        })
      },
      // 拖动中间分割条：只改 splitRatio，宽度交给 computed 的 flex 样式
      startResize () {
        if (!this.canResizePanes) {
          return
        }
        const panes = this.$el.querySelector('.problem-panes')
        if (!panes) {
          return
        }
        const rect = panes.getBoundingClientRect()
        this.$el.classList.add('is-resizing')
        document.body.style.cursor = 'col-resize'
        document.body.style.userSelect = 'none'
        const onMove = (ev) => {
          let ratio = ((ev.clientX - rect.left) / rect.width) * 100
          ratio = Math.max(20, Math.min(80, ratio))
          this.splitRatio = Math.round(ratio * 10) / 10
        }
        const onUp = () => {
          document.removeEventListener('mousemove', onMove)
          document.removeEventListener('mouseup', onUp)
          this.$el.classList.remove('is-resizing')
          document.body.style.cursor = ''
          document.body.style.userSelect = ''
          storage.set('problem-split-ratio', this.splitRatio)
        }
        document.addEventListener('mousemove', onMove)
        document.addEventListener('mouseup', onUp)
      },
      resetSplit () {
        this.splitRatio = 42
        storage.set('problem-split-ratio', 42)
      },
      // 把当前代码/语言/主题写进 localStorage（与 beforeRouteLeave 同一把 key、同一份载荷）
      saveDraftNow () {
        if (!this.problem || !this.problem._id) {
          return
        }
        this.saveDraftFor(this.problem._id, this.$route.params.contestID)
      },
      saveDraftFor (problemID, contestID) {
        if (!problemID) {
          return
        }
        storage.set(buildProblemCodeKey(problemID, contestID), {
          code: this.code,
          language: this.language,
          theme: this.theme,
          scheme: siteScheme()
        })
      },
      // 恢复某道题的本地草稿；没有草稿时把编辑器状态重置成新题的默认值
      applySavedDraft (problemID, contestID) {
        let problemCode = storage.get(buildProblemCodeKey(problemID, contestID))
        // 🔑 主题偏好只在"存的时候的明暗 == 现在的明暗"时才恢复。
        //    否则会把用户上次在亮色站点存的 'vs' 带到暗色站点上 ——
        //    这正是"深靛下编码区还是 light"的成因之一。
        //    老数据没有 scheme 字段（undefined ≠ 'light'）→ 自动落到站点默认值。
        let siteDefault = defaultEditorTheme()
        if (problemCode) {
          this.language = problemCode.language
          this.code = problemCode.code
          this.theme = (problemCode.scheme === siteScheme())
            ? problemCode.theme
            : siteDefault
          // 恢复出来的主题不是站点默认那套 ⇒ 是用户自己在编辑器里选过的，
          // 以后换站点配色时别去动它（见 onSiteThemeChange）
          this.editorThemePicked = (this.theme !== siteDefault)
          return true
        }
        this.language = 'C++'
        this.code = ''
        this.theme = siteDefault
        this.editorThemePicked = false
        return false
      },
      // 同一页面内切题（上一题/下一题）：清掉上一题的提交状态，换成新题的草稿
      prepareProblemSwitch (problemID, contestID) {
        if (this.refreshStatus) {
          clearTimeout(this.refreshStatus)
          this.refreshStatus = null
        }
        this.submissionId = ''
        this.submitted = false
        this.submitting = false
        this.statusVisible = false
        this.submissionExists = false
        this.captchaRequired = false
        this.captchaCode = ''
        this.captchaSrc = ''
        this.result = {result: 9}
        this.testResults = []
        this.debugResult = null
        this.debugStatus = ''
        this.applySavedDraft(problemID, contestID)
      },
      // 比赛/题库内：取一次题目列表用来算上一题/下一题（列表已加载就不重复请求）
      ensureNavProblems () {
        if (!this.contestID) {
          return
        }
        const list = this.$store.state.contest.contestProblems
        if (list && list.length) {
          return
        }
        const key = String(this.contestID)
        if (this._navProblemsRequested === key) {
          return
        }
        this._navProblemsRequested = key
        this.$store.dispatch('getContestProblems')
      },
      goPrevProblem () {
        if (this.prevProblemId) {
          this.goToProblem(this.prevProblemId)
        }
      },
      goNextProblem () {
        if (this.nextProblemId) {
          this.goToProblem(this.nextProblemId)
        }
      },
      goToProblem (problemID) {
        if (!problemID || String(problemID) === String(this.problemID)) {
          return
        }
        this.saveDraftNow()
        if (this.contestID) {
          this.$router.push({
            name: 'contest-problem-details',
            params: {contestID: this.contestID, problemID: problemID}
          })
        } else {
          this.$router.push({
            name: 'problem-details',
            params: {problemID: problemID}
          })
        }
      },
      onNavKeydown (e) {
        if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) {
          return
        }
        const code = e.code || ''
        const key = (e.key || '').toLowerCase()
        const isNext = code === 'KeyN' || key === 'n'
        const isPrev = code === 'KeyP' || key === 'p'
        if (isNext && this.nextProblemId) {
          e.preventDefault()
          e.stopPropagation()
          this.goNextProblem()
        } else if (isPrev && this.prevProblemId) {
          e.preventDefault()
          e.stopPropagation()
          this.goPrevProblem()
        }
      },
      // 打字时防抖存草稿（连浏览器崩溃也不丢）
      scheduleDraftSave () {
        if (this.draftTimer) {
          clearTimeout(this.draftTimer)
        }
        this.draftTimer = setTimeout(() => {
          this.draftTimer = null
          this.saveDraftNow()
        }, 1500)
      },
      onResetToTemplate () {
        this.$Modal.confirm({
          content: this.$i18n.t('m.Are_you_sure_you_want_to_reset_your_code'),
          onOk: () => {
            let template = this.problem.template
            if (template && template[this.language]) {
              this.code = template[this.language]
            } else {
              this.code = ''
            }
          }
        })
      },
      onRunTests () {
        if (!this.problem.samples || !this.problem.samples.length) {
          this.$Message.warning('本题没有样例数据')
          return
        }
        if (!this.code.trim()) {
          this.$Message.warning('代码为空，请先编写代码')
          return
        }
        this.runningTests = true
        this.testResults = []

        // Simulate test execution (client-side comparison)
        // In a real implementation, this would call a local runner or sandbox API
        setTimeout(() => {
          this.testResults = this.problem.samples.map((sample, index) => {
            // For now, just show the samples with a placeholder result
            // Real test execution would require a backend sandbox
            return {
              passed: false,
              expected: sample.output,
              actual: '(本地测试暂未实现，请提交后查看结果)',
              input: sample.input
            }
          })
          this.runningTests = false
        }, 500)
      },
      onDebug (input) {
        if (!this.code.trim()) {
          this.$Message.warning('代码为空，请先编写代码')
          return
        }
        // Only use input from MonacoEditor's internal debug panel (when @debug emits a value)
        // Otherwise keep whatever the user typed in the textarea
        if (input !== undefined) {
          this.debugInput = input
        }
        // Fallback to first sample if still empty
        if (!this.debugInput && this.problem.samples && this.problem.samples.length) {
          this.debugInput = this.problem.samples[0].input || ''
        }
        this.debugResult = null
        this.debugStatus = 'Running...'

        api.runCode({
          problem_id: this.problem.id,
          language: this.language,
          code: this.code,
          input: this.debugInput,
          contest_id: this.contestID || undefined
        }).then(res => {
          this.debugResult = res.data.data
          this.debugStatus = 'Finished'
        }).catch(err => {
          this.debugStatus = 'Error'
          const msg = (err && err.data && err.data.data) ? err.data.data : '运行失败'
          this.$Message.error(msg)
          this.debugResult = { output: msg, time_cost: 0, memory_cost: 0 }
        })
      },
      onSaveCode () {
        // Ctrl+S：以前只弹个提示、其实啥也没存 —— 现在真的存一份草稿
        this.saveDraftNow()
        this.$Message.success('代码已保存到本地')
      },
      checkSubmissionStatus () {
        // 使用setTimeout避免一些问题
        if (this.refreshStatus) {
          // 如果之前的提交状态检查还没有停止,则停止,否则将会失去timeout的引用造成无限请求
          clearTimeout(this.refreshStatus)
        }
        const checkStatus = () => {
          let id = this.submissionId
          api.getSubmission(id).then(res => {
            this.result = res.data.data
            if (Object.keys(res.data.data.statistic_info).length !== 0) {
              this.submitting = false
              this.submitted = false
              clearTimeout(this.refreshStatus)
              this.init()
            } else {
              this.refreshStatus = setTimeout(checkStatus, 2000)
            }
          }, res => {
            this.submitting = false
            clearTimeout(this.refreshStatus)
          })
        }
        this.refreshStatus = setTimeout(checkStatus, 2000)
      },
      submitCode () {
        if (this.code.trim() === '') {
          this.$error(this.$i18n.t('m.Code_can_not_be_empty'))
          return
        }
        this.submissionId = ''
        this.result = {result: 9}
        this.submitting = true
        let data = {
          problem_id: this.problem.id,
          language: this.language,
          code: this.code,
          contest_id: this.contestID
        }
        if (this.captchaRequired) {
          data.captcha = this.captchaCode
        }
        const submitFunc = (data, detailsVisible) => {
          this.statusVisible = true
          api.submitCode(data).then(res => {
            this.submissionId = res.data.data && res.data.data.submission_id
            // 定时检查状态
            this.submitting = false
            this.submissionExists = true
            if (!detailsVisible) {
              this.$Modal.success({
                title: this.$i18n.t('m.Success'),
                content: this.$i18n.t('m.Submit_code_successfully')
              })
              return
            }
            this.submitted = true
            this.checkSubmissionStatus()
          }, res => {
            this.getCaptchaSrc()
            if (res.data.data.startsWith('Captcha is required')) {
              this.captchaRequired = true
            } else if (res.data.data.includes('Test case not found')) {
              this.$error('测试用例不存在，请联系管理员')
            }
            this.submitting = false
            this.statusVisible = false
          })
        }

        if (this.contestRuleType === 'OI' && !this.OIContestRealTimePermission) {
          if (this.submissionExists) {
            this.$Modal.confirm({
              title: '',
              content: '<h3>' + this.$i18n.t('m.You_have_submission_in_this_problem_sure_to_cover_it') + '<h3>',
              onOk: () => {
                // 暂时解决对话框与后面提示对话框冲突的问题(否则一闪而过）
                setTimeout(() => {
                  submitFunc(data, false)
                }, 1000)
              },
              onCancel: () => {
                this.submitting = false
              }
            })
          } else {
            submitFunc(data, false)
          }
        } else {
          submitFunc(data, true)
        }
      },
      onCopy (event) {
        this.$success('Code copied')
      },
      onCopyError (e) {
        this.$error('Failed to copy code')
      },
      downloadTestCase (problemID) {
        let url = '/dl_test_case?problem_id=' + problemID
        utils.downloadFile(url)
      }
    },
    computed: {
      ...mapGetters(['problemSubmitDisabled', 'contestRuleType', 'OIContestRealTimePermission', 'contestStatus', 'canViewContestRank', 'isAuthenticated']),
      contest () {
        return this.$store.state.contest.contest
      },
      isExamContest () {
        return this.contest && this.contest.is_exam
      },
      enableTemplates () {
        // Disable template matching for exam contests
        return !this.isExamContest
      },
      isSplitView () {
        return this.viewMode === 'split'
      },
      // 左右模式下「题面 + 代码」同时显示，才需要中间可拖动的分割条
      canResizePanes () {
        return this.isSplitView && this.showStatement && this.showCode
      },
      // 题面栏宽度：左右模式下按拖动比例，代码隐藏时占满，其余情况交给基础 CSS
      statementPaneStyle () {
        if (!this.isSplitView || !this.showStatement) {
          return null
        }
        if (!this.showCode) {
          return {flex: '1 1 auto'}
        }
        return {flex: '0 0 ' + this.splitRatio + '%'}
      },
      contestEnded () {
        return this.contestStatus === CONTEST_STATUS.ENDED
      },
      contestProblems () {
        return this.$store.state.contest.contestProblems || []
      },
      // 上一题/下一题的题目顺序：
      // - 比赛/题库页：取本题库的题目列表（与题目列表页同序）
      // - 公共题目页：取题目列表页点进来时记在 sessionStorage 里的当前页题目顺序
      navProblemIds () {
        if (this.contestID) {
          return this.contestProblems.map(p => String(p._id))
        }
        try {
          const raw = window.sessionStorage.getItem('oj_problem_list_nav')
          const ids = raw ? JSON.parse(raw) : []
          return Array.isArray(ids) ? ids.map(id => String(id)) : []
        } catch (e) {
          return []
        }
      },
      navIndex () {
        return this.navProblemIds.indexOf(String(this.problemID || ''))
      },
      prevProblemId () {
        if (this.navIndex > 0) {
          return this.navProblemIds[this.navIndex - 1]
        }
        return ''
      },
      nextProblemId () {
        const ids = this.navProblemIds
        if (this.navIndex >= 0 && this.navIndex < ids.length - 1) {
          return ids[this.navIndex + 1]
        }
        return ''
      },
      submissionStatus () {
        return {
          text: JUDGE_STATUS[this.result.result]['name'],
          color: JUDGE_STATUS[this.result.result]['color']
        }
      },
      submissionRoute () {
        if (this.contestID) {
          const query = {problemID: this.problemID}
          if (!this.OIContestRealTimePermission && this.isAuthenticated) {
            query.myself = '1'
          }
          return {name: 'contest-submission-list', query}
        } else {
          return {name: 'submission-list', query: {problemID: this.problemID}}
        }
      }
    },
    beforeRouteLeave (to, from, next) {
      // 防止切换组件后仍然不断请求
      clearInterval(this.refreshStatus)

      this.$store.commit(types.CHANGE_CONTEST_ITEM_VISIBLE, {menu: true})
      // 与 saveDraftNow 同一份载荷（存的时候站点是明是暗也记下来，
      // 好让下次恢复主题偏好时判断该不该沿用）
      this.saveDraftNow()
      next()
    },
    watch: {
      '$route' (to, from) {
        // 同一页面内切到另一道题（上一题/下一题、浏览器后退）：
        // 先把旧题的代码存进旧题草稿，再恢复新题草稿并重新加载题目
        const toPid = to.params.problemID
        const fromPid = from.params.problemID
        if (toPid && fromPid && String(toPid) !== String(fromPid)) {
          this.saveDraftFor(fromPid, from.params.contestID)
          this.prepareProblemSwitch(toPid, to.params.contestID)
        }
        this.init()
      },
      // 一打字就防抖存草稿 ⇒ 离开页面/刷新/崩溃都不会丢
      code () {
        this.scheduleDraftSave()
      }
    }
  }
</script>

<style lang="less" scoped>
  .card-title {
    margin-left: 8px;
  }

  // 工作区工具栏：布局切换 + 题面/代码/信息显隐，统一用同一套图标按钮
  .workspace-bar {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    margin-bottom: 10px;

    // 上一题/下一题放左边，和右侧的工作区按钮分开
    .nav-group {
      margin-right: auto;
    }

    .nav-text-btn {
      width: auto;
      padding: 0 8px;
      gap: 3px;
      font-size: 12px;

      &.is-disabled {
        opacity: .4;
        cursor: not-allowed;

        &:hover {
          color: var(--c-text-3);
          background: transparent;
        }
      }
    }

    .nav-pos {
      padding: 0 4px;
      font-size: 12px;
      color: var(--c-text-3);
      white-space: nowrap;
    }

    .workspace-label {
      display: flex;
      align-items: center;
      margin-right: 10px;
      font-size: 13px;
      color: var(--c-text-3);

      .ivu-icon {
        margin-right: 4px;
        font-size: 15px;
      }
    }

    .ws-group {
      display: flex;
      align-items: center;
      padding: 2px;
      background: var(--c-bg-soft);
      border: 1px solid var(--c-border);
      border-radius: 6px;

      // Tooltip 会在按钮外包一层 .ivu-tooltip，按钮之间的间距要落在这一层
      > .ivu-tooltip + .ivu-tooltip {
        margin-left: 2px;
      }
    }

    .ws-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 24px;
      padding: 0;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: var(--c-text-3);
      font-size: 15px;
      line-height: 1;
      cursor: pointer;
      transition: background-color .15s, color .15s, opacity .15s;

      &:hover {
        color: var(--c-brand);
        background: var(--c-bg-card);
      }

      &:focus {
        outline: none;
      }

      // 选中（布局）或可见（面板）用同一套高亮；隐藏的按钮压暗
      &.is-active {
        color: var(--c-brand);
        background: var(--c-brand-tint);
      }

      &.is-off {
        opacity: .4;

        &:hover {
          opacity: 1;
        }
      }
    }

    .ws-sep {
      width: 1px;
      height: 18px;
      margin: 0 8px;
      background: var(--c-border);
    }
  }

  // 左右双栏：题面左、编辑器右，各自独立滚动。
  // 只在宽屏生效；≤900px 时回退成上下布局（否则两栏都太窄没法写代码）。
  .problem-page.is-split {
    .problem-panes {
      display: flex;
      align-items: stretch;
    }

    .statement-pane,
    .code-pane {
      // 视口高 - 顶栏(60) - content-app 上边距(80) - 工作区工具条(~40) - 余量
      height: calc(100vh - 140px);
      overflow-y: auto;
      overflow-x: hidden;
      overscroll-behavior: contain;
    }

    .statement-pane {
      flex: 0 0 42%;
      min-width: 300px;
      padding-right: 2px; // 给滚动条留一点位置，避免压住题面
    }

    .code-pane {
      flex: 1 1 0;
      min-width: 0;
    }

    // 参考 VS Code：中间分割条可拖动，双击恢复默认比例
    .pane-splitter {
      flex: 0 0 14px;
      align-self: stretch;
      display: flex;
      justify-content: center;
      cursor: col-resize;
      border-radius: 4px;

      &:hover {
        background: var(--c-bg-soft);
      }

      .pane-splitter-grip {
        width: 2px;
        align-self: stretch;
        background: var(--c-border);
        border-radius: 2px;
        transition: background-color .15s;
      }

      &:hover .pane-splitter-grip {
        background: var(--c-brand);
      }
    }

    #submit-code {
      margin-top: 0;
      margin-bottom: 0;
    }
  }

  // 拖动中：高亮分割条（光标/禁选由 startResize 内联设置，这里是 scoped 样式，管不到 body）
  .problem-page.is-resizing {
    .pane-splitter-grip {
      background: var(--c-brand);
    }
  }

  @media screen and (max-width: 1200px) {
    .problem-page.is-split {
      .statement-pane,
      .code-pane {
        // content-app 的 margin-top 在窄屏是 160
        height: calc(100vh - 220px);
      }
    }
  }

  @media screen and (max-width: 900px) {
    .problem-page.is-split {
      .problem-panes {
        display: block;
      }

      .statement-pane,
      .code-pane {
        height: auto;
        min-width: 0;
        overflow: visible;
      }

      .code-pane {
        margin-top: 20px;
      }
    }
  }

  .flex-container {
    #problem-main {
      flex: auto;
      // 🔑 min-width: 0 是必须的：flex 项的 min-width 默认是 auto，
      // 意味着它**不允许收缩到内容的最小宽度以下**。这一列里装着 Monaco 编辑器
      // （固有宽度很大），缺这一行整列就被撑住不缩 → 窗口缩小时编程框不跟随缩小。
      // 项目里其它页面（CourseProblem 的 .cp-left、NotificationList、UserHome）
      // 都踩过同一个坑并加了这一行，只有做题页漏了。
      min-width: 0;
      margin-right: 18px;
    }
    #right-column {
      flex: none;
      width: 220px;
      // 与顶部工作区工具条对齐（组高 30 + margin-bottom 10）
      margin-top: 40px;
    }
  }

  #problem-content {
    margin-top: -50px;
    .title {
      font-size: 20px;
      font-weight: 400;
      margin: 25px 0 8px 0;
      color: var(--c-brand);
      .copy {
        padding-left: 8px;
      }
    }
    p.content {
      margin-left: 25px;
      margin-right: 20px;
      font-size: 15px
    }
    .sample {
      align-items: stretch;
      &-input, &-output {
        width: 50%;
        flex: 1 1 auto;
        display: flex;
        flex-direction: column;
        margin-right: 5%;
      }
      pre {
        flex: 1 1 auto;
        align-self: stretch;
        border-style: solid;
        background: transparent;
      }
    }
  }

  #submit-code {
    margin-top: 20px;
    margin-bottom: 20px;
    .status {
      float: left;
      span {
        margin-right: 10px;
        margin-left: 10px;
      }
    }
    .captcha-container {
      display: inline-block;
      .captcha-code {
        width: auto;
        margin-top: -20px;
        margin-left: 20px;
      }
    }
  }

  #info {
    margin-bottom: 20px;
    margin-top: 20px;
    ul {
      list-style-type: none;
      li {
        border-bottom: 1px dotted var(--c-border);
        margin-bottom: 10px;
        p {
          display: inline-block;
        }
        p:first-child {
          width: 90px;
        }
        p:last-child {
          float: right;
        }
      }
    }
  }

  .fl-right {
    float: right;
  }

  // Debug panel
  .debug-panel-section {
    margin-top: 10px;

    .debug-input-area {
      margin-bottom: 10px;

      .debug-label {
        font-weight: 600;
        font-size: 13px;
        margin-bottom: 4px;
        display: inline-block;
      }
    }
  }

  .debug-results-panel {
    border: 1px solid var(--c-border);
    border-radius: 4px;
    overflow: hidden;

    .debug-results-header {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      background: var(--c-bg-soft);
      border-bottom: 1px solid var(--c-border);
      font-weight: 600;
      font-size: 13px;
    }

    .debug-meta-inline {
      margin-left: auto;
      font-weight: 400;
      color: var(--c-text-3);
      font-size: 12px;
    }

    .debug-results-body {
      .debug-io {
        margin: 0;
        padding: 10px 12px;
        // ⚠️ 原来抽 token 时翻译错了角色：把「文字色」当成了背景、把「边框色」当成了文字。
        //    --c-border 是 rgba(…,.10) —— 近乎全透明的字压在深底上 = **什么都看不见**
        //    （学生报的"调试看不到运行结果"就是这里）。代码框就该用代码的 token。
        background: var(--c-code-bg);
        color: var(--c-code-text);
        font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
        font-size: 13px;
        max-height: 200px;
        overflow-y: auto;
        white-space: pre-wrap;
        word-break: break-all;
        border-radius: 0;
      }
    }
  }

  // Test results panel
  .test-results-panel {
    margin-top: 15px;
    border: 1px solid var(--c-border);
    border-radius: 4px;
    overflow: hidden;

    .test-results-header {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 12px;
      background: var(--c-bg-soft);
      border-bottom: 1px solid var(--c-border);
      font-weight: 600;
      font-size: 13px;
    }

    .test-results-body {
      padding: 10px 12px;
    }

    .test-result-item {
      display: flex;
      gap: 10px;
      margin-bottom: 10px;
      padding: 8px;
      border-radius: 4px;
      background: var(--c-bg-soft);

      &:last-child {
        margin-bottom: 0;
      }
    }

    .test-result-status {
      flex-shrink: 0;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      font-weight: 700;
      font-size: 12px;

      &.ac {
        background: var(--c-success-tint);
        color: var(--c-success);
      }

      &.wa {
        background: var(--c-error-tint);
        color: var(--c-error);
      }
    }

    .test-result-content {
      flex: 1;
    }

    .test-result-label {
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 4px;
    }

    .test-result-diff {
      .diff-item {
        margin-bottom: 4px;

        .diff-label {
          font-size: 12px;
          color: var(--c-text-3);
        }

        .diff-value {
          margin-top: 2px;
          padding: 6px 8px;
          border-radius: 3px;
          font-size: 12px;
          overflow-x: auto;

          &.expected {
            background: var(--c-success-tint);
            color: var(--c-success);
          }

          &.actual {
            background: var(--c-error-tint);
            color: var(--c-error);
          }
        }
      }
    }
  }

  #pieChart {
    .echarts {
      height: 250px;
      width: 210px;
    }
    #detail {
      position: absolute;
      right: 10px;
      top: 10px;
    }
  }

  #pieChart-detail {
    margin-top: 20px;
    width: 500px;
    height: 440px;
  }
</style>

