<template>
  <div class="view">
    <Panel :title="title">
      <el-form label-position="top">
        <el-row :gutter="20">
          <el-col :span="24">
            <el-form-item :label="$t('m.ContestTitle')" required>
              <el-input v-model="contest.title" :placeholder="$t('m.ContestTitle')"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item :label="$t('m.ContestDescription')" required>
              <Simditor v-model="contest.description"></Simditor>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item :label="$t('m.Contest_Start_Time')" required>
              <el-date-picker
                v-model="contest.start_time"
                type="datetime"
                :placeholder="$t('m.Contest_Start_Time')">
              </el-date-picker>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item :label="$t('m.Contest_End_Time')" required>
              <el-date-picker
                v-model="contest.end_time"
                type="datetime"
                :placeholder="$t('m.Contest_End_Time')">
              </el-date-picker>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item :label="$t('m.Contest_Password')">
              <el-input v-model="contest.password" :placeholder="$t('m.Contest_Password')"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item :label="$t('m.Contest_Rule_Type')">
              <el-radio class="radio" v-model="contest.rule_type" label="ACM" :disabled="disableRuleType">ACM</el-radio>
              <el-radio class="radio" v-model="contest.rule_type" label="OI" :disabled="disableRuleType">OI</el-radio>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item :label="$t('m.Real_Time_Rank')">
              <el-switch
                v-model="contest.real_time_rank"
                active-color="#13ce66"
                inactive-color="#ff4949">
              </el-switch>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item :label="$t('m.Contest_Status')">
              <el-switch
                v-model="contest.visible"
                active-text=""
                inactive-text="">
              </el-switch>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item :label="$t('m.Exam_Mode')">
              <el-switch
                v-model="contest.is_exam"
                active-color="#ff4949"
                inactive-color="#13ce66">
              </el-switch>
              <span style="font-size:12px;color:#999;margin-left:8px">{{ $t('m.Exam_Mode_Desc') }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item :label="$t('m.Show_Problem_Links')">
              <el-switch
                v-model="contest.show_problem_links"
                active-color="#13ce66"
                inactive-color="#ff4949">
              </el-switch>
              <span style="font-size:12px;color:#999;margin-left:8px">{{ $t('m.Show_Problem_Links_Desc') }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item :label="$t('m.Question_Bank_Mode')">
              <el-switch
                v-model="contest.is_question_bank"
                active-color="#409EFF"
                inactive-color="#909399">
              </el-switch>
              <span style="font-size:12px;color:#999;margin-left:8px">{{ $t('m.Question_Bank_Mode_Desc') }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="24" v-if="contest.is_exam">
            <el-form-item label="考试名单">
              <ExamRoster v-model="contest.exam_users" />
              <div style="font-size:12px;color:#999;margin-top:4px">
                只认学号/用户名（不是姓名）。支持搜索添加、CSV/Excel 粘贴批量导入、逐条移除；
                保存比赛时后端会校验账号是否存在。名单外学生不能进入本场考试；
                <b>名单为空时本场不锁定任何人</b>，且考试必须先填名单才能发布。
              </div>
            </el-form-item>
            <el-form-item label="全站锁定">
              <el-switch
                v-model="contest.exam_global"
                :disabled="!isSuperAdmin"
                active-color="#ff4949"
                inactive-color="#13ce66">
              </el-switch>
              <span style="font-size:12px;color:#999;margin-left:8px">
                仅超级管理员可开。开启后考试期间锁定<b>所有</b>非管理员（含其他课程），请慎用。
              </span>
            </el-form-item>
            <el-alert
              v-if="examPublishBlocked"
              type="warning"
              :closable="false"
              show-icon
              title="保存会被拒绝：考试名单为空。请填写名单，或由超级管理员开启「全站锁定」后再把比赛设为可见。">
            </el-alert>
          </el-col>
          <el-col :span="24">
            <el-form-item :label="$t('m.Allowed_IP_Ranges')">
              <div v-for="(range, index) in contest.allowed_ip_ranges" :key="index">
                <el-row :gutter="20" style="margin-bottom: 15px">
                  <el-col :span="8">
                    <el-input v-model="range.value" :placeholder="$t('m.CIDR_Network')"></el-input>
                  </el-col>
                  <el-col :span="10">
                    <el-button plain icon="el-icon-fa-plus" @click="addIPRange"></el-button>
                    <el-button plain icon="el-icon-fa-trash" @click="removeIPRange(range)"></el-button>
                  </el-col>
                </el-row>
              </div>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <save @click.native="saveContest"></save>
    </Panel>
  </div>
</template>

<script>
  import api from '../../api.js'
  import Simditor from '../../components/Simditor.vue'
  import ExamRoster from '../../components/ExamRoster.vue'

  export default {
    name: 'CreateContest',
    components: {
      Simditor,
      ExamRoster
    },
    data () {
      return {
        title: 'Create Contest',
        disableRuleType: false,
        contest: {
          title: '',
          description: '',
          start_time: '',
          end_time: '',
          rule_type: 'OI',
          password: '',
          real_time_rank: true,
          visible: true,
          is_exam: false,
          exam_users: [],
          exam_global: false,
          show_problem_links: false,
          is_question_bank: false,
          allowed_ip_ranges: [{
            value: ''
          }]
        }
      }
    },
    computed: {
      isSuperAdmin () {
        return this.$store.getters.isSuperAdmin
      },
      examPublishBlocked () {
        const c = this.contest
        return !!(c.is_exam && c.visible && !c.exam_global &&
          (!c.exam_users || c.exam_users.length === 0))
      }
    },
    methods: {
      saveContest () {
        let funcName = this.$route.name === 'edit-contest' ? 'editContest' : 'createContest'
        let data = Object.assign({}, this.contest)
        let ranges = []
        for (let v of data.allowed_ip_ranges) {
          if (v.value !== '') {
            ranges.push(v.value)
          }
        }
        data.allowed_ip_ranges = ranges
        api[funcName](data).then(res => {
          this.$router.push({name: 'contest-list', query: {refresh: 'true'}})
        }).catch(() => {
        })
      },
      addIPRange () {
        this.contest.allowed_ip_ranges.push({value: ''})
      },
      removeIPRange (range) {
        let index = this.contest.allowed_ip_ranges.indexOf(range)
        if (index !== -1) {
          this.contest.allowed_ip_ranges.splice(index, 1)
        }
      }
    },
    mounted () {
      if (this.$route.name === 'edit-contest') {
        this.title = 'Edit Contest'
        this.disableRuleType = false
        api.getContest(this.$route.params.contestId).then(res => {
          let data = res.data.data
          let ranges = []
          for (let v of data.allowed_ip_ranges) {
            ranges.push({value: v})
          }
          if (ranges.length === 0) {
            ranges.push({value: ''})
          }
          data.allowed_ip_ranges = ranges
          // 老后端可能还没这个字段，缺省按「隐藏」处理
          data.show_problem_links = !!data.show_problem_links
          // 同上：缺省按「实验」处理
          data.is_question_bank = !!data.is_question_bank
          // 老后端缺省字段：按「非全站锁定」处理
          data.exam_global = !!data.exam_global
          this.contest = data
        }).catch(() => {
        })
      }
    }
  }
</script>
