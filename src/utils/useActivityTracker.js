import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { API_END_POINTS, BASE_URL } from '../api/ApiEndPonts';
import { httpRequest } from '../redux/Action';

export const useActivityTracker = (userId) => {
  const location = useLocation();
  const dispatch = useDispatch();
  const [startTime] = useState(Date.now());
  const [localSessionId, setLocalSessionId] = useState(sessionStorage.getItem('analytics_session'));

  const trackPageResponse = useSelector((state) => state.apiReducer.trackPage?.response);

  useEffect(() => {
    const newId = trackPageResponse?.data?.sessionId;
    if (newId && newId !== localSessionId) {
      sessionStorage.setItem('analytics_session', newId);
      setLocalSessionId(newId);
    }
  }, [trackPageResponse]);

  // Page View Tracker
  useEffect(() => {
    if (userId) {
      dispatch(httpRequest({
        key: API_END_POINTS.trackPage.KEY,
        data: { sessionId: localSessionId, userId, path: location.pathname }
      }));
    }
  }, [location.pathname, userId]);

  // Global Click Tracker
  useEffect(() => {
    const handleGlobalClick = (e) => {
      const el = e.target.closest('[data-track]');
      if (el && localSessionId) {
        dispatch(httpRequest({
          key: API_END_POINTS.trackClick.KEY,
          data: { sessionId: localSessionId, elementName: el.getAttribute('data-track') }
        }));
      }
    };
    document.addEventListener('click', handleGlobalClick);
    return () => document.removeEventListener('click', handleGlobalClick);
  }, [localSessionId]);

  // Tab Close Tracker
  useEffect(() => {
    const handleTabClose = () => {
      if (localSessionId) {
        const payload = JSON.stringify({ sessionId: localSessionId, timeSpentSeconds: Math.floor((Date.now() - startTime) / 1000) });
        navigator.sendBeacon(`${BASE_URL}${API_END_POINTS.endSession.END_POINT}`, new Blob([payload], { type: 'application/json' }));
      }
    };
    window.addEventListener('beforeunload', handleTabClose);
    return () => window.removeEventListener('beforeunload', handleTabClose);
  }, [localSessionId, startTime]);
};