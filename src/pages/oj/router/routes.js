// all routes here.
import {
  About,
  ACMRank,
  Announcements,
  ApplyResetPassword,
  FAQ,
  Home,
  Logout,
  NotFound,
  OIRank,
  Problem,
  ProblemList,
  ResetPassword,
  SubmissionDetails,
  SubmissionList,
  UserHome,
  CourseList,
  CourseDetail,
  NotificationList,
  VSCodeExtension
} from '../views'

import * as Contest from '@oj/views/contest'
import * as Setting from '@oj/views/setting'

export default [
  {
    name: 'home',
    path: '/',
    meta: {title: 'm.Home'},
    component: Home
  },
  {
    name: 'logout',
    path: '/logout',
    meta: {title: 'm.Logout'},
    component: Logout
  },
  {
    name: 'apply-reset-password',
    path: '/apply-reset-password',
    meta: {title: 'm.Settings'},
    component: ApplyResetPassword
  },
  {
    name: 'reset-password',
    path: '/reset-password/:token',
    meta: {title: 'm.Settings'},
    component: ResetPassword
  },
  {
    name: 'problem-list',
    path: '/problem',
    meta: {title: 'm.Problem_List'},
    component: ProblemList
  },
  {
    name: 'problem-details',
    path: '/problem/:problemID',
    meta: {title: 'm.Problems', requiresAuth: true},
    component: Problem
  },
  {
    name: 'course-list',
    path: '/course',
    meta: {title: 'Course_List'},
    component: CourseList
  },
  {
    name: 'course-detail',
    path: '/course/:courseId',
    meta: {title: 'Course_Detail'},
    component: CourseDetail
  },
  {
    name: 'vscode-extension',
    path: '/vscode',
    meta: {title: 'VS Code 插件'},
    component: VSCodeExtension
  },
  {
    name: 'submission-list',
    path: '/status',
    meta: {title: 'm.Status'},
    component: SubmissionList
  },
  {
    name: 'submission-details',
    path: '/status/:id/',
    meta: {title: 'm.Status'},
    component: SubmissionDetails
  },
  {
    name: 'contest-list',
    path: '/contest',
    // category 交给后端 ContestListAPI 过滤（experiment = 课堂实验，排除题库）
    meta: {title: 'm.Contest_List', category: 'experiment'},
    component: Contest.ContestList
  },
  {
    // 题库：复用同一个 ContestList 组件，只靠 meta.category 区分
    name: 'question-bank-list',
    path: '/question-bank',
    meta: {title: 'm.Question_Bank', category: 'question_bank'},
    component: Contest.ContestList
  },
  {
    name: 'contest-details',
    path: '/contest/:contestID/',
    component: Contest.ContestDetails,
    meta: {title: 'm.Contests'},
    children: [
      {
        name: 'contest-submission-list',
        path: 'submissions',
        component: SubmissionList
      },
      {
        name: 'contest-problem-list',
        path: 'problems',
        component: Contest.ContestProblemList
      },
      {
        name: 'contest-problem-details',
        path: 'problem/:problemID/',
        component: Problem
      },
      {
        name: 'contest-announcement-list',
        path: 'announcements',
        component: Announcements
      },
      {
        name: 'contest-rank',
        path: 'rank',
        component: Contest.ContestRank
      },
      {
        name: 'acm-helper',
        path: 'helper',
        component: Contest.ACMContestHelper
      }
    ]
  },
  {
    name: 'acm-rank',
    path: '/acm-rank',
    meta: {title: 'm.ACM_Rank'},
    component: ACMRank
  },
  {
    name: 'oi-rank',
    path: '/oi-rank',
    meta: {title: 'm.OI_Rank'},
    component: OIRank
  },
  {
    name: 'user-home',
    path: '/user-home',
    component: UserHome,
    meta: {requiresAuth: true, title: 'm.MyHome'}
  },
  {
    name: 'notifications',
    path: '/notifications',
    component: NotificationList,
    meta: {requiresAuth: true, title: 'm.Notifications'}
  },
  {
    path: '/setting',
    component: Setting.Settings,
    children: [
      {
        name: 'default-setting',
        path: '',
        meta: {requiresAuth: true, title: 'm.Settings'},
        component: Setting.ProfileSetting
      },
      {
        name: 'profile-setting',
        path: 'profile',
        meta: {requiresAuth: true, title: 'm.Settings'},
        component: Setting.ProfileSetting
      },
      {
        name: 'account-setting',
        path: 'account',
        meta: {requiresAuth: true, title: 'm.Settings'},
        component: Setting.AccountSetting
      },
      {
        name: 'security-setting',
        path: 'security',
        meta: {requiresAuth: true, title: 'm.Settings'},
        component: Setting.SecuritySetting
      }
    ]
  },
  {
    path: '/about',
    name: 'about',
    meta: {title: 'm.About'},
    component: About
  },
  {
    path: '/faq',
    name: 'faq',
    meta: {title: 'm.FAQ'},
    component: FAQ
  },
  {
    path: '*',
    meta: {title: '404'},
    component: NotFound
  }
]
