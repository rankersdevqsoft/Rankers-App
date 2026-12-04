// export const BASE_URL = 'https://api.partyridellc.com/api/'; //PROD
// export const BASE_URL = 'https://dev.partyridellc.com/api/'; //DEV
// export const BASE_URL = 'https://devqsoftbe.onrender.com/api÷/'; //LOCAL
import { Platform } from 'react-native';
import { ANDROID_HOST, IOS_HOST, API_PREFIX } from '@env';

const HOST = Platform.select({
  android: ANDROID_HOST,
  ios: IOS_HOST,
});

export const BASE_URL = `${HOST}${API_PREFIX}`; // http://10.0.2.2:8000/api/
export const SOCKET_URL = HOST;                 // http://10.0.2.2:8000
export const API_END_POINTS = {
  // ================= USER AUTH =================

  userSendSignup: {
    END_POINT: 'auth/user/signup',
    TYPE: 'POST',
    KEY: 'userSendSignup',
  },

  userVerifyOtp: {
    END_POINT: 'auth/user/verify-otp',
    TYPE: 'POST',
    KEY: 'userVerifyOtp',
  },

  userLogout: {
    END_POINT: 'auth/user/logout',
    TYPE: 'POST',
    KEY: 'userLogout',
  },

  userRefreshToken: {
    END_POINT: 'auth/user/refresh-token',
    TYPE: 'POST',
    KEY: 'userRefreshToken',
  },

  userGetMe: {
    END_POINT: 'auth/me',
    TYPE: 'GET',
    KEY: 'userGetMe',
  },

  trackUserRoute: {
    END_POINT: 'user/track-route',
    TYPE: 'POST',
    KEY: 'trackUserRoute',
  },

  // ================= SUBJECT =================

  createSubject: {
    END_POINT: 'admin/subjects',
    TYPE: 'POST',
    KEY: 'createSubject',
  },

  updateSubject: {
    END_POINT: 'admin/subjects/:id',
    TYPE: 'PUT',
    KEY: 'updateSubject',
  },

  deleteSubject: {
    END_POINT: 'admin/subjects/:id',
    TYPE: 'DELETE',
    KEY: 'deleteSubject',
  },

  getAllSubjects: {
    END_POINT: 'user/subjects',
    TYPE: 'GET',
    KEY: 'getAllSubjects',
  },

  // getSubjectById: {
  //   END_POINT: 'user/subjects/:id',
  //   TYPE: 'GET',
  //   KEY: 'getSubjectById',
  // },
  getTopicsBySubjectId: {
    END_POINT: 'user/subjects/:id/topics',
    TYPE: 'GET',
    KEY: 'getTopicsBySubjectId',
  },

  // ================= TOPIC =================

  createTopic: {
    END_POINT: 'admin/topics',
    TYPE: 'POST',
    KEY: 'createTopic',
  },

  updateTopic: {
    END_POINT: 'admin/topics/:id',
    TYPE: 'PUT',
    KEY: 'updateTopic',
  },

  deleteTopic: {
    END_POINT: 'admin/topics/:id',
    TYPE: 'DELETE',
    KEY: 'deleteTopic',
  },

  getAllTopics: {
    END_POINT: 'user/topics',
    TYPE: 'GET',
    KEY: 'getAllTopics',
  },

  getTopicById: {
    END_POINT: 'user/topics/:id',
    TYPE: 'GET',
    KEY: 'getTopicById',
  },

  // ================= CONTENT =================

  createContent: {
    END_POINT: 'admin/content',
    TYPE: 'POST',
    KEY: 'createContent',
  },

  updateContent: {
    END_POINT: 'admin/content/:id',
    TYPE: 'PUT',
    KEY: 'updateContent',
  },

  deleteContent: {
    END_POINT: 'admin/content/:id',
    TYPE: 'DELETE',
    KEY: 'deleteContent',
  },

  getAllContent: {
    END_POINT: 'user/content',
    TYPE: 'GET',
    KEY: 'getAllContent',
  },

  getContentById: {
    END_POINT: 'user/content/:id',
    TYPE: 'GET',
    KEY: 'getContentById',
  },

  // ================= QUESTIONS =================

  addQuestion: {
    END_POINT: 'admin/questions',
    TYPE: 'POST',
    KEY: 'addQuestion',
  },

  updateQuestion: {
    END_POINT: 'admin/questions/:id',
    TYPE: 'PUT',
    KEY: 'updateQuestion',
  },

  deleteQuestion: {
    END_POINT: 'admin/questions/:id',
    TYPE: 'DELETE',
    KEY: 'deleteQuestion',
  },

  getAllQuestions: {
    END_POINT: 'user/questions',
    TYPE: 'GET',
    KEY: 'getAllQuestions',
  },

  getQuestionById: {
    END_POINT: 'user/questions/:id',
    TYPE: 'GET',
    KEY: 'getQuestionById',
  },

  // ================= TEST =================

  createTest: {
    END_POINT: 'admin/test',
    TYPE: 'POST',
    KEY: 'createTest',
  },

  getAllTests: {
    END_POINT: 'user/test',
    TYPE: 'GET',
    KEY: 'getAllTests',
  },

  getTestById: {
    END_POINT: 'user/test/:id',
    TYPE: 'GET',
    KEY: 'getTestById',
  },

  startTest: {
    END_POINT: 'user/test/start',
    TYPE: 'POST',
    KEY: 'startTest',
  },

  saveAnswer: {
    END_POINT: 'user/test/save-answer',
    TYPE: 'POST',
    KEY: 'saveAnswer',
  },

  submitTest: {
    END_POINT: 'user/test/submit',
    TYPE: 'POST',
    KEY: 'submitTest',
  },

  leaderboard: {
    END_POINT: 'user/test/leaderboard/:testId',
    TYPE: 'GET',
    KEY: 'leaderboard',
  },

  myAttempts: {
    END_POINT: 'user/test/my-attempts',
    TYPE: 'GET',
    KEY: 'myAttempts',
  },

  // ================= PREVIOUS YEAR QUESTIONS =================
  getPyqSummary: {
    END_POINT: 'user/pyq/summary',
    TYPE: 'GET',
    KEY: 'getPyqSummary',
  },
  getUserAllPYQ: {
    END_POINT: 'user/pyq',
    TYPE: 'GET',
    KEY: 'getUserAllPYQ',
  },
  updateUserProfile: {
    END_POINT: 'user/update',
    TYPE: 'PUT',
    KEY: 'updateUserProfile',
  },
  deactivateMyAccount: {
    END_POINT: 'user/account/deactivate',
    TYPE: 'POST',
    KEY: 'deactivateMyAccount',
  },
  deleteMyAccount: {
    END_POINT: 'user/account/delete',
    TYPE: 'POST',
    KEY: 'deleteMyAccount',
  },
  getUserById: {
    END_POINT: 'user/:id',
    TYPE: 'GET',
    KEY: 'getUserById',
  },

  submitPyqResult: {
    END_POINT: 'user/pyq/submit-result',
    TYPE: 'POST',
    KEY: 'submitPyqResult',
  },

  submitPyqProgressAsResult: {
    END_POINT: 'user/pyq/submit-progress',
    TYPE: 'POST',
    KEY: 'submitPyqProgressAsResult',
  },

  getMyPyqResults: {
    END_POINT: 'user/pyq/my-results',
    TYPE: 'GET',
    KEY: 'getMyPyqResults',
  },

  getPyqResultById: {
    END_POINT: 'user/pyq/result/:id',
    TYPE: 'GET',
    KEY: 'getPyqResultById',
  },

  // ================= PYQ PROGRESS (WEB PARITY) =================
  savePyqProgress: {
    END_POINT: 'user/pyq/progress',
    TYPE: 'POST',
    KEY: 'savePyqProgress',
  },

  getPyqProgress: {
    END_POINT: 'user/pyq/progress',
    TYPE: 'GET',
    KEY: 'getPyqProgress',
  },

  getAllPyqProgress: {
    END_POINT: 'user/pyq/all-progress',
    TYPE: 'GET',
    KEY: 'getAllPyqProgress',
  },

  deletePyqProgress: {
    END_POINT: 'user/pyq/progress',
    TYPE: 'DELETE',
    KEY: 'deletePyqProgress',
  },

  // ================= SAVED QUESTIONS =================
  getUserSavedQuestions: {
    END_POINT: 'user/pyq/saved',
    TYPE: 'GET',
    KEY: 'getUserSavedQuestions',
  },

  getUserSavedQuestionIds: {
    END_POINT: 'user/pyq/saved-ids',
    TYPE: 'GET',
    KEY: 'getUserSavedQuestionIds',
  },

  toggleSaveQuestion: {
    END_POINT: 'user/pyq/save/:questionId',
    TYPE: 'POST',
    KEY: 'toggleSaveQuestion',
  },

  removeSavedQuestion: {
    END_POINT: 'user/pyq/save/:questionId',
    TYPE: 'DELETE',
    KEY: 'removeSavedQuestion',
  },

  getDoctorAllPYQ: {
    END_POINT: 'doctor/pyq/all',
    TYPE: 'GET',
    KEY: 'getDoctorAllPYQ',
  },

  uploadExcelPYQ: {
    END_POINT: 'doctor/pyq/upload-pyq',
    TYPE: 'POST',
    KEY: 'uploadExcelPYQ',
  },

  createManualPYQ: {
    END_POINT: 'doctor/pyq',
    TYPE: 'POST',
    KEY: 'createManualPYQ',
  },

  deletePYQ: {
    END_POINT: 'doctor/pyq/:id',
    TYPE: 'DELETE',
    KEY: 'deletePYQ',
  },
  updatePYQ: {
    END_POINT: 'doctor/pyq/:id',
    TYPE: 'PUT',
    KEY: 'updatePYQ',
  },
  getDoctorProfile: {
    END_POINT: 'doctors/profile',
    TYPE: 'GET',
    KEY: 'getDoctorProfile',
  },
  updateDoctorProfile: {
    END_POINT: 'doctors/update',
    TYPE: 'PUT',
    KEY: 'updateDoctorProfile',
  },
  createDoctorProfile: {
    END_POINT: 'doctors/create',
    TYPE: 'POST',
    KEY: 'createDoctorProfile',
  },
  acceptDoctorTerms: {
    END_POINT: 'doctors/accept-terms',
    TYPE: 'POST',
    KEY: 'acceptDoctorTerms',
  },
  // ================= ANALYTICS & TRACKING =================
  trackPage: {
    END_POINT: 'tracking/track-page',
    TYPE: 'POST',
    KEY: 'trackPage',
  },
  trackClick: {
    END_POINT: 'tracking/track-click',
    TYPE: 'POST',
    KEY: 'trackClick',
  },
  endSession: {
    END_POINT: 'tracking/end-session',
    TYPE: 'POST',
    KEY: 'endSession',
  },

  getUserTickets: {
    END_POINT: 'chat/tickets',
    TYPE: 'GET',
    KEY: 'getUserTickets',
  },
  createTicket: {
    END_POINT: 'chat/tickets',
    TYPE: 'POST',
    KEY: 'createTicket',
  },
  getTicketMessages: {
    END_POINT: 'chat/tickets/:ticketId/messages',
    TYPE: 'GET',
    KEY: 'getTicketMessages',
  },
  userSaveFcmToken: {
    KEY: 'userSaveFcmToken',
    END_POINT: 'user/save-fcm-token',
    TYPE: 'POST',
  },
  userRemoveFcmToken: {
    KEY: 'userRemoveFcmToken',
    END_POINT: 'user/remove-fcm-token',
    TYPE: 'POST',
  },

getUserNotifications: {
  END_POINT: 'notifications',
  TYPE: 'GET',
  KEY: 'getUserNotifications',
},
markNotificationRead: {
  END_POINT: 'notifications/:id/read',
  TYPE: 'PATCH',
  KEY: 'markNotificationRead',
},
markAllNotificationsRead: {
  END_POINT: 'notifications/read-all',
  TYPE: 'PATCH',
  KEY: 'markAllNotificationsRead',
},
deleteNotification: {
  END_POINT: 'notifications/:id',
  TYPE: 'DELETE',
  KEY: 'deleteNotification',
},
clearAllNotifications: {
  END_POINT: 'notifications/clear-all',
  TYPE: 'DELETE',
  KEY: 'clearAllNotifications',
},

  // ================= QUESTION REPORT =================
  createQuestionReport: {
    END_POINT: 'user/question-report',
    TYPE: 'POST',
    KEY: 'createQuestionReport',
  },
  getMyQuestionReports: {
    END_POINT: 'user/question-report/my',
    TYPE: 'GET',
    KEY: 'getMyQuestionReports',
  },

};
