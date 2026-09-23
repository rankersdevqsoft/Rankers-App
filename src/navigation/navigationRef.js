import {createNavigationContainerRef} from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

// Quit-state notification tap pe navigator abhi ready nahi hota,
// isliye action ko queue karke onReady pe chalate hain.
let pendingAction = null;

export const navigateWhenReady = (name, params) => {
  if (!name) return;

  if (navigationRef.isReady()) {
    navigationRef.navigate(name, params);
  } else {
    pendingAction = {name, params};
  }
};

export const flushPendingNavigation = () => {
  if (pendingAction && navigationRef.isReady()) {
    const {name, params} = pendingAction;
    pendingAction = null;
    navigationRef.navigate(name, params);
  }
};