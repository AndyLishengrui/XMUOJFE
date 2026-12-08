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
            <el-form-item label="考试名单（每行一个学号/用户名）">
              <el-input
                type="textarea"
                :rows="3"
                :value="(contest.exam_users || []).join('\n')"
                @input="setExamUsers"
                placeholder="每行一个学号/用户名。留空 = 考试期间锁定全部非管理员；填写后只有名单内学生进入考试模式">
              </el-input>
              <div style="font-size:12px;color:#999;margin-top:4px">
                只认学号/用户名（不是姓名）。从 Excel 复制“学号+姓名”两列时只会取第一列；
                保存时会校验账号是否存在，填错会直接报错。名单外的其他课程学生正常使用 xmuoj。
              </div>
            </el-form-item>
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

  export default {
    name: 'CreateContest',
    components: {
      Simditor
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
          show_problem_links: false,
          is_question_bank: false,
          allowed_ip_ranges: [{
            value: ''
          }]
        }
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
      setExamUsers (text) {
        const skipHeader = /^(学号|姓名|用户名|username|name|id)$/i
        const seen = new Set()
        this.contest.exam_users = String(text || '')
          .split(/\r?\n/)
          // 支持直接粘贴 Excel 两列：只取每行第一列
          .map(line => line.split(/[\s,，;；\t]+/)[0].trim())
          .filter(s => s && !skipHeader.test(s) && !seen.has(s) && seen.add(s))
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
          this.contest = data
        }).catch(() => {
        })
      }
    }
  }
</script>
