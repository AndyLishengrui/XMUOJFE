<template>
  <div>
    <NavBar></NavBar>
    <div class="content-app">
      <transition name="fadeInUp" mode="out-in">
        <router-view></router-view>
      </transition>
      <div class="footer">
        <p v-html="website.website_footer"></p>
        <p v-if="visitCount !== null" class="visit-count">本站累计访问 {{ visitCountText }} 次</p>
        <p>Powered by <a href="https://github.com/QingdaoU/OnlineJudge">OnlineJudge</a>
          <span v-if="version">&nbsp; Version: {{ version }}</span>
        </p>
      </div>
    </div>
    <BackTop></BackTop>
  </div>
</template>

<script>
  import { mapActions, mapGetters, mapState } from 'vuex'
  import NavBar from '@oj/components/NavBar.vue'

  // 考试模式下允许停留的路由（必须属于本场考试）
  const EXAM_ALLOWED_ROUTES = [
    'contest-details',
    'contest-problem-list',
    'contest-problem-details',
    'contest-announcement-list',
    'contest-submission-list'
  ]

  export default {
    name: 'app',
    components: {
      NavBar
    },
    data () {
      return {
        version: process.env.VERSION,
        visitCount: null,
        examTimer: null
      }
    },
    created () {
      try {
        document.body.removeChild(document.getElementById('app-loader'))
      } catch (e) {
      }
    },
    mounted () {
      this.getWebsiteConfig()
      this.fetchVisitCount()
      // 考试可能在使用过程中开始/结束：定期刷新 website.exam_mode
      this.examTimer = setInterval(() => this.getWebsiteConfig(), 30000)
      // 2026-12-16：等路由首次 resolve 后再执行一次考试模式跳转检查。
      // 直接刷新/打开题目链接时 website 可能比路由先到，见 enforceExamMode 注释。
      if (this.$router && typeof this.$router.onReady === 'function') {
        this.$router.onReady(() => this.enforceExamMode())
      }
    },
    beforeDestroy () {
      if (this.examTimer) {
        clearInterval(this.examTimer)
      }
    },
    methods: {
      ...mapActions(['getWebsiteConfig', 'changeDomTitle']),
      enforceExamMode () {
        const mode = this.website.exam_mode
        if (!mode || !mode.active || !mode.locked) {
          return
        }
        const route = this.$route
        // 2026-12-16 修复：初始加载时路由尚未 resolve（route.name 为空），此时不能
        // 把它当成"不在允许列表"→ 强制 replace 到问题列表，否则刷新/直链做题页会被
        // 踢回 /contest/<id>/problems。等路由就绪后由 mounted 里的 router.onReady
        // 再检查一次。
        if (!route || !route.name) {
          return
        }
        if (route.name === 'logout') {
          return
        }
        const sameContest = String((route.params || {}).contestID) === String(mode.contest_id)
        if (EXAM_ALLOWED_ROUTES.indexOf(route.name) !== -1 && sameContest) {
          return
        }
        // ⚠️ vue-router 3.0 的 replace() 不返回 Promise（返回 undefined），
        // 不能链 .catch()（会抛 TypeError）；用回调形式。
        this.$router.replace({
          name: 'contest-problem-list',
          params: {contestID: String(mode.contest_id)}
        }, () => {}, () => {})
      },
      fetchVisitCount () {
        // 由 /home/ubuntu/visit_counter/update_visits.py 定时从 nginx 日志生成
        fetch('/public/visits/visits.json', {cache: 'no-store'})
          .then(res => res.ok ? res.json() : null)
          .then(data => {
            if (data && typeof data.pv === 'number' && data.pv >= 0) {
              this.visitCount = data.pv
            }
          })
          .catch(() => {})
      }
    },
    computed: {
      ...mapState(['website']),
      ...mapGetters(['isAuthenticated']),
      visitCountText () {
        return String(this.visitCount).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
      }
    },
    watch: {
      'website': {
        handler () {
          this.changeDomTitle()
          this.enforceExamMode()
        },
        deep: true
      },
      '$route' () {
        this.changeDomTitle()
        this.enforceExamMode()
      },
      'isAuthenticated' () {
        // 登录/退出后 exam_mode.locked 会变化，立即重取一次
        this.getWebsiteConfig()
      }
    }
  }
</script>

<style lang="less">

  * {
    -webkit-box-sizing: border-box;
    -moz-box-sizing: border-box;
    box-sizing: border-box;
  }

  a {
    text-decoration: none;
    background-color: transparent;
    &:active, &:hover {
      outline-width: 0;
    }
  }


  @media screen and (max-width: 1200px) {
  .content-app {
    margin-top: 160px;
    padding: 0 2%;
  }
}

@media screen and (min-width: 1200px) {
  .content-app {
    margin-top: 80px;
    padding: 0 2%;
  }
}

  .footer {
    margin-top: 20px;
    margin-bottom: 10px;
    text-align: center;
    font-size: small;
  }

  .fadeInUp-enter-active {
    animation: fadeInUp .8s;
  }


</style>
