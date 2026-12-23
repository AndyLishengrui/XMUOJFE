import Vue from 'vue'
import router from './router'
import axios from 'axios'
import utils from '@/utils/utils'

Vue.prototype.$http = axios
axios.defaults.baseURL = '/api'
axios.defaults.xsrfHeaderName = 'X-CSRFToken'
axios.defaults.xsrfCookieName = 'csrftoken'

export default {
  // 登录
  login (username, password) {
    return ajax('login', 'post', {
      data: {
        username,
        password
      }
    })
  },
  logout () {
    return ajax('logout', 'get')
  },
  getProfile () {
    return ajax('profile', 'get')
  },
  // 获取公告列表
  getAnnouncementList (offset, limit) {
    return ajax('admin/announcement', 'get', {
      params: {
        paging: true,
        offset,
        limit
      }
    })
  },
  // 删除公告
  deleteAnnouncement (id) {
    return ajax('admin/announcement', 'delete', {
      params: {
        id
      }
    })
  },
  // 修改公告
  updateAnnouncement (data) {
    return ajax('admin/announcement', 'put', {
      data
    })
  },
  // 添加公告
  createAnnouncement (data) {
    return ajax('admin/announcement', 'post', {
      data
    })
  },
  // 获取用户列表
  getUserList (offset, limit, keyword) {
    let params = {paging: true, offset, limit}
    if (keyword) {
      params.keyword = keyword
    }
    return ajax('admin/user', 'get', {
      params: params
    })
  },
  // 批量学号 → 姓名（考试名单显示）
  lookupUsers (usernames) {
    return ajax('admin/user_lookup', 'post', {
      data: {usernames}
    })
  },
  // 考试看板
  getExamDashboard (contestId, params = {}) {
    return ajax('admin/exam_dashboard', 'get', {
      params: {contest_id: contestId, ...params}
    })
  },
  // 考试密码自动重置（看板「考试密码」面板）
  getExamPassword (contestId) {
    return ajax('admin/exam_password', 'get', {
      params: {contest_id: contestId}
    })
  },
  saveExamPassword (data) {
    return ajax('admin/exam_password/save', 'post', {
      data
    })
  },
  resetExamPassword (contestId) {
    return ajax('admin/exam_password/reset_now', 'post', {
      data: {contest_id: contestId}
    })
  },
  restoreExamPassword (contestId) {
    return ajax('admin/exam_password/restore_now', 'post', {
      data: {contest_id: contestId}
    })
  },
  // 获取单个用户信息
  getUser (id) {
    return ajax('admin/user', 'get', {
      params: {
        id
      }
    })
  },
  // 编辑用户
  editUser (data) {
    return ajax('admin/user', 'put', {
      data
    })
  },
  deleteUsers (id) {
    return ajax('admin/user', 'delete', {
      params: {
        id
      }
    })
  },
  importUsers (users) {
    return ajax('admin/user', 'post', {
      data: {
        users
      }
    })
  },
  generateUser (data) {
    return ajax('admin/generate_user', 'post', {
      data
    })
  },
  changeUserpassword (data) {
    return ajax('admin/change_userpassword', 'post', {
      data
    })
  },
  resetUserPassword (data) {
    return ajax('admin/reset_user_password', 'post', {
      data
    })
  },
  getLanguages () {
    return ajax('languages', 'get')
  },
  getSMTPConfig () {
    return ajax('admin/smtp', 'get')
  },
  createSMTPConfig (data) {
    return ajax('admin/smtp', 'post', {
      data
    })
  },
  editSMTPConfig (data) {
    return ajax('admin/smtp', 'put', {
      data
    })
  },
  testSMTPConfig (email) {
    return ajax('admin/smtp_test', 'post', {
      data: {
        email
      }
    })
  },
  getWebsiteConfig () {
    return ajax('admin/website', 'get')
  },
  editWebsiteConfig (data) {
    return ajax('admin/website', 'post', {
      data
    })
  },
  getJudgeServer () {
    return ajax('admin/judge_server', 'get')
  },
  deleteJudgeServer (hostname) {
    return ajax('admin/judge_server', 'delete', {
      params: {
        hostname: hostname
      }
    })
  },
  updateJudgeServer (data) {
    return ajax('admin/judge_server', 'put', {
      data
    })
  },
  getInvalidTestCaseList () {
    return ajax('admin/prune_test_case', 'get')
  },
  pruneTestCase (id) {
    return ajax('admin/prune_test_case', 'delete', {
      params: {
        id
      }
    })
  },
  createContest (data) {
    return ajax('admin/contest', 'post', {
      data
    })
  },
  getContest (id) {
    return ajax('admin/contest', 'get', {
      params: {
        id
      }
    })
  },
  editContest (data) {
    return ajax('admin/contest', 'put', {
      data
    })
  },
  deleteContest (id, hard = false) {
    return ajax('admin/contest', 'delete', {
      params: {
        id,
        hard: hard ? '1' : '0'
      }
    })
  },
  // 后台比赛列表。filters: {keyword, owner, status, rule_type, ordering}
  getContestList (offset, limit, filters = {}) {
    let params = {paging: true, offset, limit}
    ;['keyword', 'owner', 'status', 'rule_type', 'ordering'].forEach(key => {
      if (filters[key]) {
        params[key] = filters[key]
      }
    })
    return ajax('admin/contest', 'get', {
      params: params
    })
  },
  // 后台比赛列表「任课老师」下拉的候选项（含不可见比赛；scope 与列表一致）
  getContestTeachers () {
    return ajax('admin/contest_teachers', 'get')
  },
  getContestAnnouncementList (contestID) {
    return ajax('admin/contest/announcement', 'get', {
      params: {
        contest_id: contestID
      }
    })
  },
  createContestAnnouncement (data) {
    return ajax('admin/contest/announcement', 'post', {
      data
    })
  },
  deleteContestAnnouncement (id) {
    return ajax('admin/contest/announcement', 'delete', {
      params: {
        id
      }
    })
  },
  updateContestAnnouncement (data) {
    return ajax('admin/contest/announcement', 'put', {
      data
    })
  },
  getProblemTagList (params) {
    return ajax('admin/problem/tags', 'get', {
      params
    })
  },
  getProblemTag (id) {
    return ajax('admin/problem/tags', 'get', {
      params: {
        id
      }
    })
  },
  createProblemTag (data) {
    return ajax('admin/problem/tags', 'post', {
      data
    })
  },
  updateProblemTag (data) {
    return ajax('admin/problem/tags', 'put', {
      data
    })
  },
  deleteProblemTag (id) {
    return ajax('admin/problem/tags', 'delete', {
      params: {
        id
      }
    })
  },
  batchDeleteProblemTag (data) {
    return ajax('admin/problem/tags/batch_delete', 'post', {
      data
    })
  },
  batchUpdateProblemTag (data) {
    return ajax('admin/problem/tags/batch_update', 'put', {
      data
    })
  },
  getProblemTagAudit (params) {
    return ajax('admin/problem/tag_audit', 'get', {
      params
    })
  },
  mergeProblemTag (data) {
    return ajax('admin/problem/tag_merge', 'post', {
      data
    })
  },
  compileSPJ (data) {
    return ajax('admin/compile_spj', 'post', {
      data
    })
  },
  createProblem (data) {
    return ajax('admin/problem', 'post', {
      data
    })
  },
  editProblem (data) {
    return ajax('admin/problem', 'put', {
      data
    })
  },
  deleteProblem (id) {
    return ajax('admin/problem', 'delete', {
      params: {
        id
      }
    })
  },
  getProblem (id) {
    return ajax('admin/problem', 'get', {
      params: {
        id
      }
    })
  },
  getProblemList (params) {
    params = utils.filterEmptyValue(params)
    return ajax('admin/problem', 'get', {
      params
    })
  },
  batchUpdateProblemTags (data) {
    return ajax('admin/problem/batch_update', 'put', {
      data
    })
  },
  batchUpdateProblemSource (data) {
    return ajax('admin/problem/batch_update', 'post', {
      data
    })
  },
  // 公共题库展示顺序（仅 superadmin）
  getPublicProblemOrder () {
    return ajax('admin/problem/order', 'get')
  },
  savePublicProblemOrder (order) {
    return ajax('admin/problem/order', 'post', {
      data: {
        order
      }
    })
  },
  resetPublicProblemOrder () {
    return ajax('admin/problem/order', 'delete')
  },
  getContestProblemList (params) {
    params = utils.filterEmptyValue(params)
    return ajax('admin/contest/problem', 'get', {
      params
    })
  },
  getContestProblem (id) {
    return ajax('admin/contest/problem', 'get', {
      params: {
        id
      }
    })
  },
  createContestProblem (data) {
    return ajax('admin/contest/problem', 'post', {
      data
    })
  },
  editContestProblem (data) {
    return ajax('admin/contest/problem', 'put', {
      data
    })
  },
  batchUpdateContestProblemLanguages (data) {
    return ajax('admin/contest/problem/batch_languages', 'post', {
      data
    })
  },
  deleteContestProblem (id) {
    return ajax('admin/contest/problem', 'delete', {
      params: {
        id
      }
    })
  },
  makeContestProblemPublic (data) {
    return ajax('admin/contest_problem/make_public', 'post', {
      data
    })
  },
  addProblemFromPublic (data) {
    return ajax('admin/contest/add_problem_from_public', 'post', {
      data
    })
  },
  getReleaseNotes () {
    return ajax('admin/versions', 'get')
  },
  getDashboardInfo () {
    return ajax('admin/dashboard_info', 'get')
  },
  getSessions () {
    return ajax('sessions', 'get')
  },
  exportProblems (data) {
    return ajax('export_problem', 'post', {
      data
    })
  },
  // ========== 教材管理 ==========
  getCourses () {
    return ajax('admin/groups/courses', 'get')
  },
  getCourse (id) {
    return ajax('admin/groups/courses', 'get', { params: { id } })
  },
  createCourse (data) {
    return ajax('admin/groups/courses', 'post', { data })
  },
  updateCourse (data) {
    return ajax('admin/groups/courses', 'put', { data })
  },
  deleteCourse (id, confirm = false) {
    return ajax('admin/groups/courses', 'delete', { params: { id, confirm: confirm ? 'true' : undefined } })
  },
  deleteCoursePreview (id) {
    return this.deleteCourse(id, false)
  },
  deleteCourseConfirm (id) {
    return this.deleteCourse(id, true)
  },
  getChapters (courseId) {
    return ajax('admin/groups/chapters', 'get', { params: { course_id: courseId } })
  },
  createChapter (data) {
    return ajax('admin/groups/chapters', 'post', { data })
  },
  updateChapter (data) {
    return ajax('admin/groups/chapters', 'put', { data })
  },
  deleteChapter (courseId, chapterId) {
    return ajax('admin/groups/chapters', 'delete', { params: { course_id: courseId, id: chapterId } })
  },
  getChapterProblems (courseId, chapterId) {
    return ajax('admin/groups/problems', 'get', { params: { course_id: courseId, chapter_id: chapterId } })
  },
  addProblemToChapter (data) {
    return ajax('admin/groups/problems', 'post', { data })
  },
  updateChapterProblem (data) {
    return ajax('admin/groups/problems', 'put', { data })
  },
  removeProblemFromChapter (courseId, chapterId, displayId) {
    return ajax('admin/groups/problems', 'delete', {
      params: { course_id: courseId, chapter_id: chapterId, display_id: displayId }
    })
  },
  moveProblemToChapter (data) {
    return ajax('admin/groups/problems/move', 'post', { data })
  },
  getProblemTitles (ids) {
    return ajax('admin/groups/problem_titles', 'post', { data: { ids } })
  },
  // notification
  sendNotification (data) {
    return ajax('admin/notification', 'post', {
      data
    })
  },
  getSentNotifications (offset, limit) {
    return ajax('admin/notification/sent', 'get', {
      params: {offset, limit}
    })
  }
}

/**
 * @param url
 * @param method get|post|put|delete...
 * @param params like queryString. if a url is index?a=1&b=2, params = {a: '1', b: '2'}
 * @param data post data, use for method put|post
 * @returns {Promise}
 */
function ajax (url, method, options) {
  if (options !== undefined) {
    var {params = {}, data = {}} = options
  } else {
    params = data = {}
  }
  return new Promise((resolve, reject) => {
    axios({
      url,
      method,
      params,
      data
    }).then(res => {
      // API正常返回(status=20x), 是否错误通过有无error判断
      if (res.data.error !== null) {
        Vue.prototype.$error(res.data.data)
        reject(res)
        // // 若后端返回为登录，则为session失效，应退出当前登录用户
        if (res.data.data.startsWith('Please login')) {
          router.push({name: 'login'})
        }
      } else {
        resolve(res)
        if (method !== 'get') {
          Vue.prototype.$success('Succeeded')
        }
      }
    }, res => {
      // API请求异常，一般为Server error 或 network error
      reject(res)
      Vue.prototype.$error(res.data.data)
    })
  })
}
