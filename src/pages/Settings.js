import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { nodeApi, dotnetApi } from '../api/axios';
import { LogoutAttempt, updateUserType, setUserType } from '../actions/auth_actions';
import { DATING_FREE, DATING_ON } from '../api/config';
import { useModeSwitch } from '../components/ModeSwitch';

const CHANGE_AUTO_REFRESH_VALUE = '/api/v1/user/autoRefresh';
const CHANGE_WALLPAPER = '/api/v1/user/updateWallpaperData';
const GET_EMAIL_UPDATES_STATUS_ENDPOINT = '/Customer/IsEmailsSubscribed';
const STOP_NOTIFICATION_STATUS_ENDPOINT = '/Customer/UnsubscribeEmail';
const START_NOTIFICATION__STATUS_ENDPOINT = '/Customer/SubscribeEmail';
const SUSPEND_ACCOUNT_ENDPOINT = '/Customer/SuspendAccount';
const SET_USER_ONLINE_STATUS = '/Customer/SetUserOnlineStatus';

const WALLPAPERS = [
  { id: 'default', label: 'Default', color: '#ffffff' },
  { id: 'light-green', label: 'Light Green', color: '#e8f5e9' },
  { id: 'light-blue', label: 'Light Blue', color: '#e3f2fd' },
  { id: 'light-pink', label: 'Light Pink', color: '#fce4ec' },
  { id: 'light-yellow', label: 'Light Yellow', color: '#fffde7' },
  { id: 'light-purple', label: 'Light Purple', color: '#f3e5f5' },
];

function Settings() {
  const modeSwitch = useModeSwitch();
  const [loading, setLoading] = useState(false);
  const [emailSubscribed, setEmailSubscribed] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [selectedWallpaper, setSelectedWallpaper] = useState('default');
  const [showSuspendConfirm, setShowSuspendConfirm] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const store = useSelector((s) => s);
  const token = store.authReducer.login_access_token;
  const email = store.authReducer.email;
  const userType = store.authReducer.userType;
  const profile = store.authReducer.getProfileData || {};

  useEffect(() => {
    getEmailUpdateStatus();
    // Load auto-refresh from profile if available
    if (profile.autoRefresh !== undefined) {
      setAutoRefresh(!!profile.autoRefresh);
    }
    if (profile.wallpaper) {
      setSelectedWallpaper(profile.wallpaper);
    }
  }, []);

  const getEmailUpdateStatus = async () => {
    try {
      const res = await dotnetApi.post(GET_EMAIL_UPDATES_STATUS_ENDPOINT, {
        email: email,
      });
      if (res.data?.StatusCode === 200) {
        setEmailSubscribed(res.data.SubscribeEmail);
      }
    } catch (err) {
      console.error('getEmailUpdateStatus error:', err);
    }
  };

  const toggleEmailSubscription = async () => {
    setLoading(true);
    try {
      const endpoint = emailSubscribed
        ? STOP_NOTIFICATION_STATUS_ENDPOINT
        : START_NOTIFICATION__STATUS_ENDPOINT;
      const res = await dotnetApi.post(endpoint, {
        authorization: token,
      });
      if (res.data?.StatusCode === 200) {
        setEmailSubscribed(!emailSubscribed);
      }
    } catch (err) {
      console.error('toggleEmailSubscription error:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleAutoRefresh = async () => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('autoRefresh', autoRefresh ? 'false' : 'true');
      const res = await nodeApi.post(CHANGE_AUTO_REFRESH_VALUE, formData);
      if (res.data?.statusCode === 200) {
        setAutoRefresh(!autoRefresh);
      }
    } catch (err) {
      console.error('toggleAutoRefresh error:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateWallpaper = async (wallpaperId) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('wallpaper', wallpaperId);
      const res = await nodeApi.post(CHANGE_WALLPAPER, formData);
      if (res.data?.statusCode === 200) {
        setSelectedWallpaper(wallpaperId);
      }
    } catch (err) {
      console.error('updateWallpaper error:', err);
    } finally {
      setLoading(false);
    }
  };

  const suspendAccount = async () => {
    setLoading(true);
    try {
      const res = await dotnetApi.post(SUSPEND_ACCOUNT_ENDPOINT, {
        authorization: token,
      });
      if (res.data?.StatusCode === 200 && res.data?.Message === 'Success') {
        await dispatch(LogoutAttempt());
        localStorage.removeItem('accessUserToken');
        navigate('/login');
      } else {
        alert('Something went wrong');
      }
    } catch (err) {
      console.error('suspendAccount error:', err);
      alert('Something went wrong');
    } finally {
      setLoading(false);
      setShowSuspendConfirm(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      const res = await dotnetApi.post(SET_USER_ONLINE_STATUS, {
        authorization: token,
        IsOnline: 0,
      });
      if (res.data?.StatusCode === 200) {
        await dispatch(LogoutAttempt());
        localStorage.removeItem('accessUserToken');
        navigate('/login');
      } else {
        alert('Something went wrong');
      }
    } catch (err) {
      console.error('handleLogout error:', err);
      // Still logout on error
      await dispatch(LogoutAttempt());
      localStorage.removeItem('accessUserToken');
      navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <button onClick={() => navigate(-1)} style={styles.backBtn}>
          &#8592;
        </button>
        <h2 style={styles.title}>Settings</h2>
      </div>

      {loading && <div style={styles.loadingBar}>Processing...</div>}

      {/* Email Subscription Toggle */}
      <div style={styles.section}>
        <div style={styles.row} onClick={toggleEmailSubscription}>
          <span style={styles.icon}>🔔</span>
          <span style={styles.label}>Get Updates in Email</span>
          <div
            style={{
              ...styles.toggle,
              backgroundColor: emailSubscribed ? '#1a6b3a' : '#ccc',
            }}
          >
            <div
              style={{
                ...styles.toggleThumb,
                transform: emailSubscribed ? 'translateX(20px)' : 'translateX(0)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Auto-Refresh Toggle */}
      <div style={styles.section}>
        <div style={styles.row} onClick={toggleAutoRefresh}>
          <span style={styles.icon}>🔄</span>
          <span style={styles.label}>Auto-Refresh Feed</span>
          <div
            style={{
              ...styles.toggle,
              backgroundColor: autoRefresh ? '#1a6b3a' : '#ccc',
            }}
          >
            <div
              style={{
                ...styles.toggleThumb,
                transform: autoRefresh ? 'translateX(20px)' : 'translateX(0)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Social Mode / Dating Mode (same switch as the top menu and the app). Hidden while DATING_ON is false. */}
      {DATING_ON && (
      <div style={styles.section}>
        <button style={styles.menuRow} onClick={modeSwitch.requestSwitch}>
          <span style={styles.icon}>&#x21C4;</span>
          <span style={styles.label}>{modeSwitch.label}</span>
        </button>
        <p style={{ margin: '4px 10px 0', fontSize: 13, color: '#666' }}>
          {modeSwitch.userType === 'dating'
            ? 'You are in Dating mode: your feed and new posts are for members in Dating mode.'
            : 'You are in Social mode: your feed shows friends and community posts.'}
        </p>
      </div>
      )}

      {/* Wallpaper Selection */}
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Chat Wallpaper</h3>
        <div style={styles.wallpaperGrid}>
          {WALLPAPERS.map((wp) => (
            <button
              key={wp.id}
              onClick={() => updateWallpaper(wp.id)}
              style={{
                ...styles.wallpaperItem,
                backgroundColor: wp.color,
                border:
                  selectedWallpaper === wp.id
                    ? '3px solid #1a6b3a'
                    : '2px solid #ddd',
              }}
            >
              <span style={styles.wallpaperLabel}>{wp.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Navigation items */}
      <div style={styles.section}>
        <button style={styles.menuRow} onClick={() => navigate('/change-password')}>
          <span style={styles.icon}>🔒</span>
          <span style={styles.label}>Change Password</span>
        </button>
      </div>

      {!DATING_FREE && (
      <div style={styles.section}>
        <button style={styles.menuRow} onClick={() => navigate('/subscription')}>
          <span style={styles.icon}>📋</span>
          <span style={styles.label}>Plans</span>
        </button>
      </div>
      )}

      <div style={styles.section}>
        <button style={styles.menuRow} onClick={() => navigate('/choose-tutorial')}>
          <span style={styles.icon}>📖</span>
          <span style={styles.label}>Tutorials</span>
        </button>
      </div>

      {/* Delete / Suspend Account */}
      <div style={styles.section}>
        <button
          style={styles.menuRow}
          onClick={() => setShowSuspendConfirm(true)}
        >
          <span style={styles.icon}>⚠️</span>
          <span style={{ ...styles.label, color: '#d32f2f' }}>Delete Account</span>
        </button>
      </div>

      {/* Logout */}
      <div style={styles.section}>
        <button style={styles.menuRow} onClick={handleLogout}>
          <span style={styles.icon}>🚪</span>
          <span style={{ ...styles.label, color: '#d32f2f' }}>Logout</span>
        </button>
      </div>

      {modeSwitch.dialog}

      {/* Suspend confirmation modal */}
      {showSuspendConfirm && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <h3 style={{ margin: '0 0 16px', color: '#333' }}>
              Are you sure you want to delete your account?
            </h3>
            <p style={{ color: '#666', marginBottom: 24 }}>
              This action will suspend your account. You will be logged out.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button
                style={styles.cancelBtn}
                onClick={() => setShowSuspendConfirm(false)}
              >
                Cancel
              </button>
              <button style={styles.dangerBtn} onClick={suspendAccount}>
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: 600,
    margin: '0 auto',
    padding: 16,
    backgroundColor: '#fff',
    minHeight: '100vh',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  backBtn: {
    background: 'none',
    border: 'none',
    fontSize: 24,
    cursor: 'pointer',
    padding: '4px 8px',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: '#1a6b3a',
    fontSize: 22,
    fontWeight: 'bold',
    margin: 0,
  },
  loadingBar: {
    textAlign: 'center',
    padding: 8,
    backgroundColor: '#e8f5e9',
    borderRadius: 4,
    marginBottom: 16,
    color: '#1a6b3a',
    fontSize: 14,
  },
  section: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    paddingLeft: 10,
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    padding: '14px 10px',
    cursor: 'pointer',
    borderRadius: 8,
  },
  menuRow: {
    display: 'flex',
    alignItems: 'center',
    padding: '14px 10px',
    cursor: 'pointer',
    borderRadius: 8,
    background: 'none',
    border: 'none',
    width: '100%',
    textAlign: 'left',
  },
  icon: {
    fontSize: 24,
    marginRight: 12,
    width: 30,
    textAlign: 'center',
  },
  label: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 2,
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    flexShrink: 0,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: '50%',
    backgroundColor: '#fff',
    transition: 'transform 0.2s',
    boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
  },
  wallpaperGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 12,
    padding: '0 10px',
  },
  wallpaperItem: {
    height: 70,
    borderRadius: 8,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'border-color 0.2s',
  },
  wallpaperLabel: {
    fontSize: 12,
    fontWeight: 500,
    color: '#555',
  },
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    maxWidth: 400,
    width: '90%',
  },
  cancelBtn: {
    padding: '10px 24px',
    borderRadius: 20,
    border: '1px solid #ccc',
    background: '#fff',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 600,
  },
  dangerBtn: {
    padding: '10px 24px',
    borderRadius: 20,
    border: 'none',
    background: '#d32f2f',
    color: '#fff',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 600,
  },
};

export default Settings;
