import Vue from 'vue'
import VueRouter from 'vue-router'
import routes from './routes'
import storage from '@/utils/storage'
import {STORAGE_KEY} from '@/utils/constants'
import {sync} from 'vuex-router-sync'
import {types, default as store} from '../../../store'

Vue.use(VueRouter)

const router = new VueRouter({
  mode: 'history',
  scrollBehavior (to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return {x: 0, y: 0}
    }
  },
  routes
})

// 考试模式下允许停留的路由（必须属于本场考试）
const EXAM_ALLOWED_ROUTES = [
  'contest-details',
  'contest-problem-list',
  'contest-problem-details',
  'contest-announcement-list',
  'contest-submission-list'
]

// 全局身份确认 + 考试模式路由守卫
router.beforeEach((to, from, next) => {
  Vue.prototype.$Loading.start()
  if (to.matched.some(record => record.meta.requiresAuth) && !storage.get(STORAGE_KEY.AUTHED)) {
    Vue.prototype.$error('Please login first')
    store.commit(types.CHANGE_MODAL_STATUS, {mode: 'login', visible: true})
    next({
      name: 'home'
    })
    return
  }

  const examMode = store.state.website.exam_mode
  if (examMode && examMode.active && examMode.locked && to.name !== 'logout') {
    const sameContest = String(to.params.contestID) === String(examMode.contest_id)
    if (EXAM_ALLOWED_ROUTES.indexOf(to.name) === -1 || !sameContest) {
      next({
        name: 'contest-problem-list',
        params: {contestID: String(examMode.contest_id)}
      })
      return
    }
  }
  next()
})

router.afterEach((to, from, next) => {
  Vue.prototype.$Loading.finish()
})

sync(store, router)

export default router
