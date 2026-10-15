// Re-export core notification utilities from notifications service
// to keep single source of truth across the app
export {
  getFCMToken,
  getStoredOrCurrentFCMToken,
  deleteFCMToken,
  sendTokenToBackend,
  syncFcmToken,
  requestUserPermission,
} from './notifications';