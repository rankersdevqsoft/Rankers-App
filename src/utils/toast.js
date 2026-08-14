import Toast from 'react-native-toast-message';


// =====================================================
// SUCCESS
// =====================================================

export const showSuccess = message => {

  Toast.show({
    type: 'success',
    text1: 'Success',
    text2: message,
    position: 'top',
    visibilityTime: 2500,
    autoHide: true,
    topOffset: 50,
  });

};


// =====================================================
// ERROR
// =====================================================

export const showError = message => {

  Toast.show({
    type: 'error',
    text1: 'Error',
    text2: message,
    position: 'top',
    visibilityTime: 3000,
    autoHide: true,
    topOffset: 50,
  });

};


// =====================================================
// WARNING
// =====================================================

export const showWarning = message => {

  Toast.show({
    type: 'info',
    text1: 'Warning',
    text2: message,
    position: 'top',
    visibilityTime: 2500,
    autoHide: true,
    topOffset: 50,
  });

};


// =====================================================
// INFO
// =====================================================

export const showInfo = message => {

  Toast.show({
    type: 'info',
    text1: 'Info',
    text2: message,
    position: 'top',
    visibilityTime: 2500,
    autoHide: true,
    topOffset: 50,
  });

};


// =====================================================
// HIDE
// =====================================================

export const hideToast = () => {

  Toast.hide();

};