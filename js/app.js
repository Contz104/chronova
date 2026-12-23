import {
  AuthService,
  validateConfirmPassword,
  validateEmail,
  validatePassword,
} from './authService.js?v=3.1';
import { ExpiredCleanupService } from './cleanupService.js?v=3.1';
import { ChronovaClockPicker } from './clockPicker.js?v=3.1';
import { EVENT_CATEGORIES } from './config.js?v=3.1';
import { ChronovaDatePicker } from './datePicker.js?v=3.1';
import { initFirebase } from './firebaseClient.js?v=3.1';
import { REQUIRE_EMAIL_VERIFICATION } from './firebaseConfig.js?v=3.1';
import { FirestoreCountdownService } from './firestoreService.js?v=3.1';
import { analyzeLocalMigration, executeLocalMigration } from './migrationService.js?v=3.1';
import {
  clearAllEvents,
  generateId,
  loadEvents,
  loadSettings,
  saveEvents,
  saveSettings,
} from './storage.js?v=3.1';
import {
  formatLiveClock,
  formatTargetDate,
  formatTargetTime,
  getCountdownBreakdown,
  getDefaultFutureInputs,
  getLocalTimezone,
  padUnit,
  parseLocalDateTime,
} from './timeEngine.js?v=3.1';
import {
  attachImageErrorFallbacks,
  buildDetailsContentHtml,
  buildEmptyStateHtml,
  buildEventCardHtml,
  buildSpotlightHtml,
  isValidHttpUrl,
  showToast,
} from './ui.js?v=3.1';

const state = {
  mode: 'loading', // 'loading' | 'cloud' | 'local-preview'
  firebaseConfigured: false,
  user: null,
  syncState: 'syncing', // 'synced' | 'syncing' | 'cached' | 'offline' | 'error' | 'local'
  isOnline: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
  migrationPromptedForUid: null,
  pendingMigrationPlan: null,

  events: [],
  settings: loadSettings(),
  activeNav: 'dashboard', // 'dashboard' | 'upcoming' | 'completed' | 'settings'
  statusFilter: 'all', // 'all' | 'active' | 'completed'
  categoryFilter: 'all',
  searchQuery: '',
  sortBy: 'nearest', // 'nearest' | 'newest' | 'title'
  detailsEventId: null,
  confirmAction: null,
  completedIds: new Set(),
  justCompletedIds: new Set(),
};

let authService = null;
let firestoreService = null;
let cleanupService = null;
let authUnsubscribe = null;
let periodicCleanupTimer = null;

const dom = {
  // Auth & Loading Screens
  authLoadingScreen: document.getElementById('auth-loading-screen'),
  authScreen: document.getElementById('auth-screen'),
  appShell: document.getElementById('app-shell'),
  firebaseSetupNotice: document.getElementById('firebase-setup-notice'),
  authAlert: document.getElementById('auth-alert'),
  authModeTabs: document.getElementById('auth-mode-tabs'),
  tabLogin: document.getElementById('tab-login'),
  tabRegister: document.getElementById('tab-register'),
  loginForm: document.getElementById('login-form'),
  loginEmail: document.getElementById('login-email'),
  loginPassword: document.getElementById('login-password'),
  loginSubmitBtn: document.getElementById('login-submit-btn'),
  gotoForgotBtn: document.getElementById('goto-forgot-btn'),
  registerForm: document.getElementById('register-form'),
  registerEmail: document.getElementById('register-email'),
  registerPassword: document.getElementById('register-password'),
  registerConfirm: document.getElementById('register-confirm'),
  registerSubmitBtn: document.getElementById('register-submit-btn'),
  forgotForm: document.getElementById('forgot-form'),
  forgotEmail: document.getElementById('forgot-email'),
  forgotSubmitBtn: document.getElementById('forgot-submit-btn'),
  backToLoginBtn: document.getElementById('back-to-login-btn'),
  verifyEmailPanel: document.getElementById('verify-email-panel'),
  verifyEmailAddress: document.getElementById('verify-email-address'),
  verifyCheckBtn: document.getElementById('verify-check-btn'),
  verifyResendBtn: document.getElementById('verify-resend-btn'),
  verifyLogoutBtn: document.getElementById('verify-logout-btn'),
  localPreviewBtn: document.getElementById('local-preview-btn'),

  // Account, Sync & Banners
  syncStatusPill: document.getElementById('sync-status-pill'),
  syncStatusText: document.getElementById('sync-status-text'),
  accountMenuBtn: document.getElementById('account-menu-btn'),
  accountTriggerEmail: document.getElementById('account-trigger-email'),
  accountDropdown: document.getElementById('account-dropdown'),
  accountDropdownEmail: document.getElementById('account-dropdown-email'),
  accountDropdownStatus: document.getElementById('account-dropdown-status'),
  accountMigrateBtn: document.getElementById('account-migrate-btn'),
  accountSettingsBtn: document.getElementById('account-settings-btn'),
  accountLogoutBtn: document.getElementById('account-logout-btn'),
  sidebarLogoutBtn: document.getElementById('sidebar-logout-btn'),
  offlineBanner: document.getElementById('offline-banner'),
  verificationBanner: document.getElementById('verification-banner'),
  bannerResendVerifyBtn: document.getElementById('banner-resend-verify-btn'),
  statStorageCaption: document.getElementById('stat-storage-caption'),
  settingsAccountEmail: document.getElementById('settings-account-email'),
  settingsLogoutBtn: document.getElementById('settings-logout-btn'),
  settingsMigrateBtn: document.getElementById('settings-migrate-btn'),

  // Migration Modal
  migrationModal: document.getElementById('migration-modal'),
  migrationSummaryBox: document.getElementById('migration-summary-box'),
  migrationKeepBackup: document.getElementById('migration-keep-backup'),
  migrationConfirmBtn: document.getElementById('migration-confirm-btn'),

  // Sidebar & Navigation
  sidebar: document.getElementById('sidebar'),
  sidebarBackdrop: document.getElementById('sidebar-backdrop'),
  mobileMenuBtn: document.getElementById('mobile-menu-btn'),
  navItems: document.querySelectorAll('[data-nav]'),
  navCountTotal: document.getElementById('nav-count-total'),
  navCountActive: document.getElementById('nav-count-active'),
  navCountCompleted: document.getElementById('nav-count-completed'),

  // Clocks
  sidebarLiveTime: document.getElementById('sidebar-live-time'),
  sidebarLiveDate: document.getElementById('sidebar-live-date'),
  topbarLiveTime: document.getElementById('topbar-live-time'),
  topbarLiveDate: document.getElementById('topbar-live-date'),

  // Views & Stats
  viewDashboard: document.getElementById('view-dashboard'),
  viewSettings: document.getElementById('view-settings'),
  statTotal: document.getElementById('stat-total'),
  statActive: document.getElementById('stat-active'),
  statUpcoming: document.getElementById('stat-upcoming'),
  statCompleted: document.getElementById('stat-completed'),
  statNearestLabel: document.getElementById('stat-nearest-label'),
  spotlightContainer: document.getElementById('spotlight-container'),
  eventsContainer: document.getElementById('events-container'),
  eventsSectionTitle: document.getElementById('events-section-title'),
  eventsSectionSubtitle: document.getElementById('events-section-subtitle'),

  // Filters
  searchInput: document.getElementById('search-input'),
  statusButtons: document.querySelectorAll('[data-status-filter]'),
  categoryFilter: document.getElementById('category-filter'),
  sortSelect: document.getElementById('sort-select'),

  // Create Triggers
  topbarCreateBtn: document.getElementById('topbar-create-btn'),
  heroCreateBtn: document.getElementById('hero-create-btn'),

  // Create / Edit Form Modal
  formModal: document.getElementById('event-form-modal'),
  formModalTitle: document.getElementById('form-modal-title'),
  form: document.getElementById('countdown-form'),
  fieldId: document.getElementById('field-event-id'),
  fieldTitle: document.getElementById('field-title'),
  fieldDescription: document.getElementById('field-description'),
  fieldDate: document.getElementById('field-date'),
  fieldDateTrigger: document.getElementById('field-date-trigger'),
  fieldDateDisplay: document.getElementById('field-date-display'),
  datePickerModal: document.getElementById('date-picker-modal'),
  fieldTime: document.getElementById('field-time'),
  fieldTimeTrigger: document.getElementById('field-time-trigger'),
  fieldTimeDisplay: document.getElementById('field-time-display'),
  fieldCategory: document.getElementById('field-category'),
  clockPickerModal: document.getElementById('clock-picker-modal'),
  fieldImage: document.getElementById('field-image'),
  titleCharCount: document.getElementById('title-char-count'),
  descCharCount: document.getElementById('desc-char-count'),
  formTimezoneNote: document.getElementById('form-timezone-note'),
  imagePreviewWrapper: document.getElementById('image-preview-wrapper'),
  imagePreviewEl: document.getElementById('image-preview-el'),
  formSubmitBtn: document.getElementById('form-submit-btn'),

  errorTitle: document.getElementById('error-title'),
  errorDescription: document.getElementById('error-description'),
  errorDate: document.getElementById('error-date'),
  errorTime: document.getElementById('error-time'),
  errorImage: document.getElementById('error-image'),

  // Details Modal
  detailsModal: document.getElementById('event-details-modal'),
  detailsContent: document.getElementById('details-modal-content'),
  detailsEditBtn: document.getElementById('details-edit-btn'),
  detailsDeleteBtn: document.getElementById('details-delete-btn'),

  // Confirm Modal
  confirmModal: document.getElementById('confirm-modal'),
  confirmTitle: document.getElementById('confirm-modal-title'),
  confirmMessage: document.getElementById('confirm-modal-message'),
  confirmActionBtn: document.getElementById('confirm-modal-action'),

  // Settings
  clockFormatButtons: document.querySelectorAll('[data-clock-format]'),
  themeButtons: document.querySelectorAll('[data-theme-choice]'),
  glowToggle: document.getElementById('setting-glow-toggle'),
  clearAllBtn: document.getElementById('clear-all-btn'),
  storageSummaryText: document.getElementById('storage-summary-text'),
};

/* ---------- Settings, Theme & Pickers ---------- */

function applySettingsToDom() {
  document.documentElement.dataset.theme = state.settings.theme;
  document.documentElement.dataset.glow = state.settings.ambientGlow ? 'on' : 'off';

  dom.clockFormatButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.clockFormat === state.settings.clockFormat);
  });

  dom.themeButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.themeChoice === state.settings.theme);
  });

  if (dom.glowToggle) {
    dom.glowToggle.checked = Boolean(state.settings.ambientGlow);
  }
}

function syncDateDisplay() {
  const dateVal = dom.fieldDate.value.trim();
  if (!dateVal) {
    dom.fieldDateDisplay.textContent = 'Select Date';
    return;
  }
  dom.fieldDateDisplay.textContent = formatTargetDate(dateVal, '12:00');
}

function syncTimeDisplay() {
  const timeVal = dom.fieldTime.value.trim() || '20:00';
  const refDate = dom.fieldDate.value.trim() || '2027-01-01';
  dom.fieldTimeDisplay.textContent = formatTargetTime(
    refDate,
    timeVal,
    state.settings.clockFormat,
  );
}

const datePicker = new ChronovaDatePicker({
  modalEl: dom.datePickerModal,
  onConfirm: (canonicalDate) => {
    dom.fieldDate.value = canonicalDate;
    syncDateDisplay();
    dom.fieldDateTrigger.classList.remove('is-invalid');
    dom.errorDate.hidden = true;
    dom.errorDate.textContent = '';
  },
});

const clockPicker = new ChronovaClockPicker({
  modalEl: dom.clockPickerModal,
  getClockFormat: () => state.settings.clockFormat,
  onConfirm: (canonicalTime) => {
    dom.fieldTime.value = canonicalTime;
    syncTimeDisplay();
    dom.fieldTimeTrigger.classList.remove('is-invalid');
    dom.errorTime.hidden = true;
    dom.errorTime.textContent = '';
  },
});

function updateSettings(partial) {
  state.settings = { ...state.settings, ...partial };
  saveSettings(state.settings);
  applySettingsToDom();
  updateLiveClocks();
  syncTimeDisplay();
  renderAll();
}

/* ---------- Sync & Network Status UI ---------- */

function setSyncState(nextSync) {
  state.syncState = nextSync;
  const effective = !state.isOnline && state.mode === 'cloud' ? 'offline' : nextSync;

  dom.syncStatusPill.className = 'sync-pill';

  switch (effective) {
    case 'synced':
      dom.syncStatusPill.classList.add('sync-pill--synced');
      dom.syncStatusText.textContent = 'Cloud Synced';
      break;
    case 'syncing':
      dom.syncStatusPill.classList.add('sync-pill--syncing');
      dom.syncStatusText.textContent = 'Syncing...';
      break;
    case 'cached':
      dom.syncStatusPill.classList.add('sync-pill--syncing');
      dom.syncStatusText.textContent = 'Syncing Cache';
      break;
    case 'offline':
      dom.syncStatusPill.classList.add('sync-pill--offline');
      dom.syncStatusText.textContent = 'Offline';
      break;
    case 'error':
      dom.syncStatusPill.classList.add('sync-pill--error');
      dom.syncStatusText.textContent = 'Sync Error';
      break;
    case 'local':
    default:
      dom.syncStatusPill.classList.add('sync-pill--offline');
      dom.syncStatusText.textContent = 'Local Preview';
      break;
  }

  dom.offlineBanner.hidden = state.isOnline || state.mode !== 'cloud';
}

function updateAccountUi() {
  if (state.mode === 'local-preview') {
    dom.accountTriggerEmail.textContent = 'Local Preview';
    dom.accountDropdownEmail.textContent = 'Local Browser Storage';
    dom.accountDropdownStatus.textContent = 'Cloud sync disabled (configure Firebase)';
    dom.accountDropdownStatus.classList.add('is-unverified');
    dom.accountLogoutBtn.textContent = 'Back to Sign In';
    dom.sidebarLogoutBtn.textContent = 'Back to Sign In';
    dom.settingsAccountEmail.textContent = 'Local Preview Mode (Firebase not configured)';
    dom.settingsLogoutBtn.textContent = 'Back to Sign In';
    dom.statStorageCaption.textContent = 'Saved locally in browser';
    dom.verificationBanner.hidden = true;
    dom.accountMigrateBtn.hidden = true;
    dom.settingsMigrateBtn.hidden = true;
    return;
  }

  const email = state.user?.email || 'Account';
  const verified = Boolean(state.user?.emailVerified);

  dom.accountTriggerEmail.textContent = email;
  dom.accountDropdownEmail.textContent = email;
  dom.accountDropdownStatus.textContent = verified ? 'Email Verified' : 'Email Not Verified';
  dom.accountDropdownStatus.classList.toggle('is-unverified', !verified);
  dom.accountLogoutBtn.textContent = 'Sign Out';
  dom.sidebarLogoutBtn.textContent = 'Sign Out';
  dom.settingsAccountEmail.textContent = `${email} (${verified ? 'Verified' : 'Unverified'})`;
  dom.settingsLogoutBtn.textContent = 'Sign Out';
  dom.statStorageCaption.textContent = 'Synced via Cloud Firestore';
  dom.verificationBanner.hidden = verified;

  const hasLocalEvents = loadEvents().length > 0;
  dom.accountMigrateBtn.hidden = !hasLocalEvents;
  dom.settingsMigrateBtn.hidden = false;
}

/* ---------- Auth Screen Switching ---------- */

function showAuthAlert(message, type = 'info') {
  if (!message) {
    dom.authAlert.hidden = true;
    dom.authAlert.textContent = '';
    return;
  }
  dom.authAlert.className = 'auth-alert';
  if (type === 'error') dom.authAlert.classList.add('auth-alert--error');
  if (type === 'success') dom.authAlert.classList.add('auth-alert--success');
  if (type === 'warning') dom.authAlert.classList.add('auth-alert--warning');
  dom.authAlert.textContent = message;
  dom.authAlert.hidden = false;
}

function setAuthPanel(panel) {
  showAuthAlert('');

  const showTabs = panel === 'login' || panel === 'register';
  dom.authModeTabs.hidden = !showTabs;
  dom.tabLogin.classList.toggle('is-active', panel === 'login');
  dom.tabLogin.setAttribute('aria-selected', String(panel === 'login'));
  dom.tabRegister.classList.toggle('is-active', panel === 'register');
  dom.tabRegister.setAttribute('aria-selected', String(panel === 'register'));

  dom.loginForm.hidden = panel !== 'login';
  dom.registerForm.hidden = panel !== 'register';
  dom.forgotForm.hidden = panel !== 'forgot';
  dom.verifyEmailPanel.hidden = panel !== 'verify';
}

function showAuthView(panel = 'login') {
  dom.authLoadingScreen.hidden = true;
  dom.appShell.hidden = true;
  dom.authScreen.hidden = false;
  closeAllModals();
  setAuthPanel(panel);
}

function showDashboardShell() {
  dom.authLoadingScreen.hidden = true;
  dom.authScreen.hidden = true;
  dom.appShell.hidden = false;
  updateAccountUi();
  renderAll();
}

function setButtonLoading(btn, isLoading, loadingText, defaultText) {
  btn.disabled = isLoading;
  btn.textContent = isLoading ? loadingText : defaultText;
}

/* ---------- Cloud Sync, Cleanup & Migration ---------- */

function stopCloudSession() {
  if (firestoreService) {
    firestoreService.unsubscribe();
  }
  if (periodicCleanupTimer !== null) {
    window.clearInterval(periodicCleanupTimer);
    periodicCleanupTimer = null;
  }
  state.events = [];
  state.completedIds.clear();
  state.justCompletedIds.clear();
  state.pendingMigrationPlan = null;
}

async function runExpiredCleanupCheck(uid, eventsSnapshot = state.events) {
  if (!uid || !cleanupService || state.mode !== 'cloud') return;

  const expired = cleanupService.findExpiredEvents(eventsSnapshot, Date.now());
  if (expired.length > 0) {
    await cleanupService.cleanupExpiredEvents(uid, expired, {
      onDeleted: (deletedIds) => {
        if (deletedIds.length > 0) {
          showToast(
            'Expired Countdown Cleaned',
            `${deletedIds.length} expired countdown${deletedIds.length > 1 ? 's' : ''} removed automatically.`,
            'info',
          );
        }
      },
      onOfflineQueued: () => {
        setSyncState('offline');
      },
    });
  } else {
    await cleanupService.flushPendingQueue(uid, {
      onDeleted: (deletedIds) => {
        if (deletedIds.length > 0) {
          showToast(
            'Pending Cleanup Synced',
            `Removed ${deletedIds.length} expired countdown${deletedIds.length > 1 ? 's' : ''} after reconnection.`,
            'success',
          );
        }
      },
    });
  }
}

function checkAndPromptMigration(uid, cloudEvents, forceOpen = false) {
  if (state.mode !== 'cloud' || !uid) return;

  const localEvents = loadEvents();
  if (localEvents.length === 0) {
    if (forceOpen) {
      showToast('No Local Countdowns', 'No countdowns found in browser LocalStorage.', 'info');
    }
    return;
  }

  const analysis = analyzeLocalMigration(localEvents, cloudEvents);
  if (!analysis.hasMigratable) {
    if (forceOpen) {
      showToast(
        'Already Up to Date',
        `All ${analysis.totalLocal} local countdowns are already synced or expired.`,
        'info',
      );
    }
    return;
  }

  if (!forceOpen && state.migrationPromptedForUid === uid) return;
  state.migrationPromptedForUid = uid;
  state.pendingMigrationPlan = analysis;

  dom.migrationSummaryBox.innerHTML = `
    <div><strong>${analysis.toImport.length}</strong> active countdown${analysis.toImport.length === 1 ? '' : 's'} ready to import to Cloud Firestore.</div>
    ${analysis.duplicates.length > 0 ? `<div>${analysis.duplicates.length} duplicate${analysis.duplicates.length === 1 ? '' : 's'} skipped automatically.</div>` : ''}
    ${analysis.expired.length > 0 ? `<div>${analysis.expired.length} expired local countdown${analysis.expired.length === 1 ? '' : 's'} skipped.</div>` : ''}
  `;
  dom.migrationKeepBackup.checked = true;
  openModal('migration-modal');
}

function startCloudSession(user) {
  stopCloudSession();
  state.mode = 'cloud';
  state.user = user;
  showDashboardShell();
  setSyncState(state.isOnline ? 'syncing' : 'offline');

  // Immediately flush any pending offline deletions belonging to this user
  void cleanupService.flushPendingQueue(user.uid);

  let firstSnapshotHandled = false;

  firestoreService.subscribe(user.uid, {
    onSyncState: (syncStatus) => {
      setSyncState(syncStatus);
    },
    onData: (cloudEvents) => {
      // Detect any expired documents immediately & clean them up
      const expired = cleanupService.findExpiredEvents(cloudEvents, Date.now());
      if (expired.length > 0) {
        void runExpiredCleanupCheck(user.uid, cloudEvents);
      }

      // Hide any expired docs pending deletion from active UI immediately
      state.events = cleanupService.filterActiveDisplayEvents(user.uid, cloudEvents);
      renderAll();
      updateAccountUi();

      if (!firstSnapshotHandled) {
        firstSnapshotHandled = true;
        checkAndPromptMigration(user.uid, cloudEvents, false);
      }
    },
    onError: (friendlyMsg) => {
      showToast('Cloud Sync Error', friendlyMsg, 'danger');
    },
  });

  // Lightweight periodic expiration check (every 60s, zero Firestore reads)
  periodicCleanupTimer = window.setInterval(() => {
    if (state.mode === 'cloud' && state.user) {
      void runExpiredCleanupCheck(state.user.uid, state.events);
    }
  }, 60000);
}

function enterLocalPreviewMode() {
  stopCloudSession();
  state.mode = 'local-preview';
  state.user = null;
  state.events = loadEvents();
  setSyncState('local');
  showDashboardShell();
  showToast(
    'Local Preview Mode',
    'Countdowns are stored in this browser until Firebase config is added.',
    'info',
  );
}

/* ---------- Navigation & Mobile Drawer ---------- */

function closeMobileSidebar() {
  dom.sidebar.classList.remove('is-open');
  dom.sidebarBackdrop.hidden = true;
  dom.mobileMenuBtn.setAttribute('aria-expanded', 'false');
}

function openMobileSidebar() {
  dom.sidebar.classList.add('is-open');
  dom.sidebarBackdrop.hidden = false;
  dom.mobileMenuBtn.setAttribute('aria-expanded', 'true');
}

function closeAccountDropdown() {
  dom.accountDropdown.hidden = true;
  dom.accountMenuBtn.setAttribute('aria-expanded', 'false');
}

function switchView(targetNav) {
  state.activeNav = targetNav;
  closeMobileSidebar();
  closeAccountDropdown();

  dom.navItems.forEach((item) => {
    if (item.tagName === 'BUTTON') {
      item.classList.toggle('is-active', item.dataset.nav === targetNav);
    }
  });

  if (targetNav === 'settings') {
    dom.viewDashboard.hidden = true;
    dom.viewSettings.hidden = false;
    updateStorageSummary();
    return;
  }

  dom.viewSettings.hidden = true;
  dom.viewDashboard.hidden = false;

  if (targetNav === 'upcoming') {
    state.statusFilter = 'active';
  } else if (targetNav === 'completed') {
    state.statusFilter = 'completed';
  } else {
    state.statusFilter = 'all';
  }

  syncFilterControls();
  renderDashboard();
}

function syncFilterControls() {
  dom.statusButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.statusFilter === state.statusFilter);
  });
  dom.categoryFilter.value = state.categoryFilter;
  dom.sortSelect.value = state.sortBy;
  dom.searchInput.value = state.searchQuery;
}

/* ---------- Category Dropdowns ---------- */

function populateCategorySelects() {
  const uniqueCategories = new Set(EVENT_CATEGORIES);
  state.events.forEach((ev) => {
    if (ev.category) uniqueCategories.add(ev.category);
  });

  const currentFilter = state.categoryFilter;
  dom.categoryFilter.innerHTML = '<option value="all">All Categories</option>';
  dom.fieldCategory.innerHTML = '';

  Array.from(uniqueCategories).forEach((cat) => {
    const filterOpt = document.createElement('option');
    filterOpt.value = cat;
    filterOpt.textContent = cat;
    dom.categoryFilter.appendChild(filterOpt);

    const formOpt = document.createElement('option');
    formOpt.value = cat;
    formOpt.textContent = cat;
    dom.fieldCategory.appendChild(formOpt);
  });

  if (uniqueCategories.has(currentFilter)) {
    dom.categoryFilter.value = currentFilter;
  } else {
    state.categoryFilter = 'all';
    dom.categoryFilter.value = 'all';
  }
}

/* ---------- Filtering, Sorting & Rendering ---------- */

function computeFilteredEvents(nowMs) {
  const query = state.searchQuery.trim().toLowerCase();

  const annotated = state.events.map((event) => ({
    event,
    breakdown: getCountdownBreakdown(event.targetDate, event.targetTime, nowMs),
    targetMs:
      typeof event.targetMs === 'number'
        ? event.targetMs
        : parseLocalDateTime(event.targetDate, event.targetTime),
  }));

  const filtered = annotated.filter(({ event, breakdown }) => {
    if (state.statusFilter === 'active' && breakdown.isCompleted) return false;
    if (state.statusFilter === 'completed' && !breakdown.isCompleted) return false;

    if (state.categoryFilter !== 'all' && event.category !== state.categoryFilter) {
      return false;
    }

    if (query) {
      const hay = `${event.title} ${event.description} ${event.category}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    return true;
  });

  filtered.sort((a, b) => {
    if (state.sortBy === 'newest') {
      return Date.parse(b.event.createdAt) - Date.parse(a.event.createdAt);
    }
    if (state.sortBy === 'title') {
      return a.event.title.localeCompare(b.event.title);
    }
    if (!a.breakdown.isCompleted && b.breakdown.isCompleted) return -1;
    if (a.breakdown.isCompleted && !b.breakdown.isCompleted) return 1;
    if (!a.breakdown.isCompleted && !b.breakdown.isCompleted) {
      return a.targetMs - b.targetMs;
    }
    return b.targetMs - a.targetMs;
  });

  return { annotated, filtered };
}

function updateStatsAndBadges(annotated) {
  const total = annotated.length;
  const activeList = annotated
    .filter((item) => !item.breakdown.isCompleted)
    .sort((a, b) => a.targetMs - b.targetMs);
  const completedCount = total - activeList.length;

  dom.statTotal.textContent = String(total);
  dom.statActive.textContent = String(activeList.length);
  dom.statUpcoming.textContent = String(activeList.length);
  dom.statCompleted.textContent = String(completedCount);

  dom.navCountTotal.textContent = String(total);
  dom.navCountActive.textContent = String(activeList.length);
  dom.navCountCompleted.textContent = String(completedCount);

  const nearest = activeList[0] || null;
  if (nearest) {
    dom.statNearestLabel.textContent = `Next: ${nearest.event.title}`;
  } else {
    dom.statNearestLabel.textContent =
      completedCount > 0 ? 'All events completed' : 'No upcoming milestone yet';
  }

  return nearest;
}

function updateSectionHeading(count) {
  const titles = {
    all: 'All Countdowns',
    active: 'Active & Upcoming Countdowns',
    completed: 'Completed Events',
  };
  dom.eventsSectionTitle.textContent = `${titles[state.statusFilter]} (${count})`;
}

function updateStorageSummary() {
  if (!dom.storageSummaryText) return;
  const count = state.events.length;
  if (state.mode === 'cloud') {
    const pendingCount =
      state.user && cleanupService ? cleanupService.getPendingIds(state.user.uid).length : 0;
    dom.storageSummaryText.textContent =
      `Cloud Firestore currently stores ${count} active countdown${count === 1 ? '' : 's'} for this account` +
      (pendingCount > 0 ? ` (${pendingCount} expired cleanup pending reconnect).` : '.');
  } else {
    dom.storageSummaryText.textContent = `LocalStorage currently stores ${count} countdown${count === 1 ? '' : 's'} on this browser.`;
  }
}

function renderDashboard() {
  if (dom.appShell.hidden) return;

  const nowMs = Date.now();
  const { annotated, filtered } = computeFilteredEvents(nowMs);
  const nearest = updateStatsAndBadges(annotated);

  annotated.forEach(({ event, breakdown }) => {
    if (breakdown.isCompleted) {
      state.completedIds.add(event.id);
    } else {
      state.completedIds.delete(event.id);
    }
  });

  if (nearest && state.statusFilter !== 'completed') {
    dom.spotlightContainer.hidden = false;
    dom.spotlightContainer.innerHTML = buildSpotlightHtml(
      nearest.event,
      nearest.breakdown,
      state.settings.clockFormat,
    );
  } else {
    dom.spotlightContainer.hidden = true;
    dom.spotlightContainer.innerHTML = '';
  }

  updateSectionHeading(filtered.length);

  if (filtered.length === 0) {
    dom.eventsContainer.innerHTML = buildEmptyStateHtml(state.events.length > 0);
  } else {
    dom.eventsContainer.innerHTML = filtered
      .map(({ event, breakdown }) =>
        buildEventCardHtml(
          event,
          breakdown,
          state.settings.clockFormat,
          state.justCompletedIds.has(event.id),
        ),
      )
      .join('');
    attachImageErrorFallbacks(dom.eventsContainer);
  }

  if (state.detailsEventId && !dom.detailsModal.hidden) {
    renderOpenDetailsModal(nowMs);
  }

  updateStorageSummary();
}

function renderOpenDetailsModal(nowMs = Date.now()) {
  const ev = state.events.find((item) => item.id === state.detailsEventId);
  if (!ev) {
    closeModal('event-details-modal');
    return;
  }
  const breakdown = getCountdownBreakdown(ev.targetDate, ev.targetTime, nowMs);
  dom.detailsContent.innerHTML = buildDetailsContentHtml(
    ev,
    breakdown,
    state.settings.clockFormat,
  );
  attachImageErrorFallbacks(dom.detailsContent);
}

function renderAll() {
  populateCategorySelects();
  renderDashboard();
}

/* ---------- Live 1-Second Clock & Local Countdown Engine ---------- */

function updateLiveClocks() {
  const now = new Date();
  const { timeText, dateText } = formatLiveClock(now, state.settings.clockFormat);
  dom.sidebarLiveTime.textContent = timeText;
  dom.sidebarLiveDate.textContent = dateText;
  dom.topbarLiveTime.textContent = timeText;
  dom.topbarLiveDate.textContent = dateText;
}

function tickEverySecond() {
  updateLiveClocks();
  if (dom.appShell.hidden) return;

  const nowMs = Date.now();
  let needsFullRerender = false;
  const newlyCompleted = [];

  for (const event of state.events) {
    const breakdown = getCountdownBreakdown(event.targetDate, event.targetTime, nowMs);
    const wasCompleted = state.completedIds.has(event.id);

    if (breakdown.isCompleted && !wasCompleted) {
      state.completedIds.add(event.id);
      state.justCompletedIds.add(event.id);
      newlyCompleted.push(event);
      needsFullRerender = true;
    } else if (!breakdown.isCompleted) {
      const safeId =
        typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
          ? CSS.escape(event.id)
          : event.id;
      const timerNodes = document.querySelectorAll(
        `[data-countdown-id="${safeId}"][data-completed="false"]`,
      );
      timerNodes.forEach((node) => {
        const dEl = node.querySelector('[data-unit="days"]');
        const hEl = node.querySelector('[data-unit="hours"]');
        const mEl = node.querySelector('[data-unit="minutes"]');
        const sEl = node.querySelector('[data-unit="seconds"]');
        if (dEl) dEl.textContent = padUnit(breakdown.days);
        if (hEl) hEl.textContent = padUnit(breakdown.hours);
        if (mEl) mEl.textContent = padUnit(breakdown.minutes);
        if (sEl) sEl.textContent = padUnit(breakdown.seconds);
      });
    }
  }

  if (needsFullRerender) {
    newlyCompleted.forEach((ev) => {
      showToast('EVENT COMPLETED', `"${ev.title}" has reached zero!`, 'success');
    });

    if (state.mode === 'cloud' && state.user && cleanupService) {
      // Immediately remove expired events from active dashboard & trigger Firestore delete (or offline queue)
      const expiredIds = new Set(newlyCompleted.map((ev) => ev.id));
      state.events = state.events.filter((ev) => !expiredIds.has(ev.id));
      renderDashboard();
      void runExpiredCleanupCheck(state.user.uid, newlyCompleted);
    } else {
      renderDashboard();
    }

    window.setTimeout(() => {
      newlyCompleted.forEach((ev) => state.justCompletedIds.delete(ev.id));
    }, 2000);
  }
}

function startLiveEngine() {
  updateLiveClocks();

  const scheduleNext = () => {
    const delay = 1000 - (Date.now() % 1000) + 15;
    window.setTimeout(() => {
      tickEverySecond();
      scheduleNext();
    }, delay);
  };

  scheduleNext();
}

/* ---------- Modals ---------- */

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.hidden = true;
  if (modalId === 'event-details-modal') state.detailsEventId = null;
  if (modalId === 'confirm-modal') state.confirmAction = null;

  const anyOpen = [
    dom.formModal,
    dom.detailsModal,
    dom.confirmModal,
    dom.migrationModal,
  ].some((m) => m && !m.hidden);
  if (!anyOpen) {
    document.body.style.overflow = '';
  }
}

function closeAllModals() {
  datePicker.close();
  clockPicker.close();
  closeModal('confirm-modal');
  closeModal('migration-modal');
  closeModal('event-form-modal');
  closeModal('event-details-modal');
}

/* ---------- Create & Edit Countdown Form ---------- */

function clearFormErrors() {
  [
    [dom.fieldTitle, dom.errorTitle],
    [dom.fieldDescription, dom.errorDescription],
    [dom.fieldDateTrigger, dom.errorDate],
    [dom.fieldTimeTrigger, dom.errorTime],
    [dom.fieldImage, dom.errorImage],
  ].forEach(([input, errEl]) => {
    input.classList.remove('is-invalid');
    errEl.hidden = true;
    errEl.textContent = '';
  });
}

function setFieldError(inputEl, errorEl, message) {
  inputEl.classList.add('is-invalid');
  errorEl.textContent = message;
  errorEl.hidden = false;
}

function updateImagePreview() {
  const url = dom.fieldImage.value.trim();
  if (!url || !isValidHttpUrl(url)) {
    dom.imagePreviewWrapper.hidden = true;
    dom.imagePreviewEl.removeAttribute('src');
    return;
  }
  dom.imagePreviewEl.src = url;
  dom.imagePreviewWrapper.hidden = false;
}

function openCreateModal() {
  clearFormErrors();
  populateCategorySelects();
  const defaults = getDefaultFutureInputs(14);

  dom.formModalTitle.textContent = 'Create New Countdown';
  dom.formSubmitBtn.textContent = 'Save Countdown';
  dom.fieldId.value = '';
  dom.fieldTitle.value = '';
  dom.fieldDescription.value = '';
  dom.fieldDate.value = defaults.targetDate;
  syncDateDisplay();
  dom.fieldTime.value = defaults.targetTime;
  syncTimeDisplay();
  dom.fieldCategory.value = EVENT_CATEGORIES[0];
  dom.fieldImage.value = '';

  dom.titleCharCount.textContent = '0/80';
  dom.descCharCount.textContent = '0/400';
  dom.formTimezoneNote.textContent = `Calculated live from current time in your local timezone (${getLocalTimezone()}).`;
  dom.imagePreviewWrapper.hidden = true;

  openModal('event-form-modal');
  dom.fieldTitle.focus();
}

function openEditModal(eventId) {
  const ev = state.events.find((item) => item.id === eventId);
  if (!ev) return;

  clearFormErrors();
  populateCategorySelects();

  dom.formModalTitle.textContent = 'Edit Countdown';
  dom.formSubmitBtn.textContent = 'Save Changes';
  dom.fieldId.value = ev.id;
  dom.fieldTitle.value = ev.title;
  dom.fieldDescription.value = ev.description;
  dom.fieldDate.value = ev.targetDate;
  syncDateDisplay();
  dom.fieldTime.value = ev.targetTime;
  syncTimeDisplay();
  dom.fieldCategory.value = ev.category || EVENT_CATEGORIES[0];
  dom.fieldImage.value = ev.imageUrl || '';

  dom.titleCharCount.textContent = `${ev.title.length}/80`;
  dom.descCharCount.textContent = `${ev.description.length}/400`;
  dom.formTimezoneNote.textContent = `Calculated live from current time in your local timezone (${getLocalTimezone()}).`;
  updateImagePreview();

  openModal('event-form-modal');
  dom.fieldTitle.focus();
}

async function handleFormSubmit(e) {
  e.preventDefault();
  clearFormErrors();

  const existingId = dom.fieldId.value.trim();
  const title = dom.fieldTitle.value.trim();
  const description = dom.fieldDescription.value.trim();
  const targetDate = dom.fieldDate.value.trim();
  const targetTime = dom.fieldTime.value.trim();
  const category = dom.fieldCategory.value.trim() || EVENT_CATEGORIES[0];
  const imageUrl = dom.fieldImage.value.trim();

  let hasErrors = false;

  if (!title) {
    setFieldError(dom.fieldTitle, dom.errorTitle, 'Please enter an event title.');
    hasErrors = true;
  } else if (title.length < 2) {
    setFieldError(dom.fieldTitle, dom.errorTitle, 'Title must be at least 2 characters.');
    hasErrors = true;
  }

  if (!description) {
    setFieldError(
      dom.fieldDescription,
      dom.errorDescription,
      'Please describe what will happen at this event.',
    );
    hasErrors = true;
  }

  if (!targetDate) {
    setFieldError(dom.fieldDateTrigger, dom.errorDate, 'Please select a target date.');
    hasErrors = true;
  }

  if (!targetTime) {
    setFieldError(dom.fieldTimeTrigger, dom.errorTime, 'Please select a target time.');
    hasErrors = true;
  }

  const targetMs = parseLocalDateTime(targetDate, targetTime);
  if (targetDate && targetTime && Number.isNaN(targetMs)) {
    setFieldError(dom.fieldDateTrigger, dom.errorDate, 'Please enter a valid calendar date and time.');
    hasErrors = true;
  }

  if (imageUrl && !isValidHttpUrl(imageUrl)) {
    setFieldError(
      dom.fieldImage,
      dom.errorImage,
      'Please enter a valid http:// or https:// image URL.',
    );
    hasErrors = true;
  }

  if (hasErrors) return;

  // Cloud Firestore mode
  if (state.mode === 'cloud' && state.user && firestoreService) {
    const defaultText = existingId ? 'Save Changes' : 'Save Countdown';
    setButtonLoading(dom.formSubmitBtn, true, 'Saving...', defaultText);
    try {
      const payload = { title, description, targetDate, targetTime, targetMs, category, imageUrl };
      const result = existingId
        ? await firestoreService.updateCountdown(state.user.uid, existingId, payload)
        : await firestoreService.createCountdown(state.user.uid, payload);

      if (!result.ok) {
        showToast('Save Failed', result.error, 'danger');
        return;
      }

      closeModal('event-form-modal');
      if (state.activeNav === 'settings') switchView('dashboard');
      showToast(
        existingId ? 'Countdown Updated' : 'Countdown Synced',
        `"${title}" saved to your cloud account.`,
        'success',
      );
    } finally {
      setButtonLoading(dom.formSubmitBtn, false, 'Saving...', defaultText);
    }
    return;
  }

  // Local Preview fallback mode (only when Firebase placeholders are still present)
  const nowIso = new Date().toISOString();
  if (existingId) {
    const nextEvents = state.events.map((ev) =>
      ev.id === existingId
        ? { ...ev, title, description, targetDate, targetTime, targetMs, category, imageUrl, updatedAt: nowIso }
        : ev,
    );
    const saved = saveEvents(nextEvents);
    if (!saved.ok) {
      showToast('Save Failed', saved.error, 'danger');
      return;
    }
    state.events = nextEvents;
    closeModal('event-form-modal');
    renderAll();
    showToast('Countdown Updated', `"${title}" has been updated.`, 'success');
  } else {
    const newEvent = {
      id: generateId(),
      title,
      description,
      targetDate,
      targetTime,
      targetMs,
      category,
      imageUrl,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const nextEvents = [newEvent, ...state.events];
    const saved = saveEvents(nextEvents);
    if (!saved.ok) {
      showToast('Save Failed', saved.error, 'danger');
      return;
    }
    state.events = nextEvents;
    closeModal('event-form-modal');
    if (state.activeNav === 'settings') switchView('dashboard');
    else renderAll();
    showToast('Countdown Created', `"${title}" is now ticking live.`, 'success');
  }
}

/* ---------- Details, Delete & Clear Actions ---------- */

function openDetailsModal(eventId) {
  const ev = state.events.find((item) => item.id === eventId);
  if (!ev) return;
  state.detailsEventId = ev.id;
  renderOpenDetailsModal();
  openModal('event-details-modal');
}

function requestDeleteEvent(eventId) {
  const ev = state.events.find((item) => item.id === eventId);
  if (!ev) return;

  dom.confirmTitle.textContent = 'Delete Countdown?';
  dom.confirmMessage.textContent = `Are you sure you want to permanently delete "${ev.title}"? This cannot be undone.`;
  dom.confirmActionBtn.textContent = 'Delete Countdown';

  state.confirmAction = async () => {
    if (state.mode === 'cloud' && state.user && firestoreService) {
      setButtonLoading(dom.confirmActionBtn, true, 'Deleting...', 'Delete Countdown');
      try {
        const res = await firestoreService.deleteCountdown(state.user.uid, eventId);
        if (!res.ok) {
          showToast('Delete Failed', res.error, 'danger');
          return;
        }
        if (state.detailsEventId === eventId) closeModal('event-details-modal');
        closeModal('confirm-modal');
        showToast('Countdown Deleted', `"${ev.title}" removed from cloud.`, 'info');
      } finally {
        setButtonLoading(dom.confirmActionBtn, false, 'Deleting...', 'Delete Countdown');
      }
      return;
    }

    const nextEvents = state.events.filter((item) => item.id !== eventId);
    const saved = saveEvents(nextEvents);
    if (!saved.ok) {
      showToast('Delete Failed', saved.error, 'danger');
      return;
    }
    state.events = nextEvents;
    state.completedIds.delete(eventId);
    if (state.detailsEventId === eventId) closeModal('event-details-modal');
    closeModal('confirm-modal');
    renderAll();
    showToast('Countdown Deleted', `"${ev.title}" was removed.`, 'info');
  };

  openModal('confirm-modal');
}

function requestClearAllData() {
  if (state.events.length === 0) {
    showToast('Nothing to Clear', 'You have no saved countdowns right now.', 'info');
    return;
  }

  const targetName = state.mode === 'cloud' ? 'your Cloud Firestore account' : 'browser LocalStorage';
  dom.confirmTitle.textContent = 'Clear All Countdown Data?';
  dom.confirmMessage.textContent = `This will permanently delete all ${state.events.length} countdowns from ${targetName}. Are you sure?`;
  dom.confirmActionBtn.textContent = 'Clear Everything';

  state.confirmAction = async () => {
    if (state.mode === 'cloud' && state.user && firestoreService) {
      setButtonLoading(dom.confirmActionBtn, true, 'Clearing...', 'Clear Everything');
      try {
        const ids = state.events.map((ev) => ev.id);
        const res = await firestoreService.deleteAllCountdowns(state.user.uid, ids);
        if (!res.ok) {
          showToast('Clear Failed', res.error, 'danger');
          return;
        }
        closeModal('confirm-modal');
        showToast('All Data Cleared', 'All cloud countdowns have been deleted.', 'info');
      } finally {
        setButtonLoading(dom.confirmActionBtn, false, 'Clearing...', 'Clear Everything');
      }
      return;
    }

    const cleared = clearAllEvents();
    if (!cleared.ok) {
      showToast('Clear Failed', cleared.error, 'danger');
      return;
    }
    state.events = [];
    state.completedIds.clear();
    closeModal('confirm-modal');
    renderAll();
    showToast('All Data Cleared', 'Every saved countdown has been removed.', 'info');
  };

  openModal('confirm-modal');
}

/* ---------- Authentication Handlers ---------- */

async function handleLoginSubmit(e) {
  e.preventDefault();
  showAuthAlert('');

  if (!authService) {
    showAuthAlert('Firebase is not configured yet. Follow FIREBASE_SETUP.md to add your config.', 'warning');
    return;
  }

  const emailErr = validateEmail(dom.loginEmail.value);
  if (emailErr) return showAuthAlert(emailErr, 'error');

  const passErr = validatePassword(dom.loginPassword.value, false);
  if (passErr) return showAuthAlert(passErr, 'error');

  setButtonLoading(dom.loginSubmitBtn, true, 'Signing in...', 'Sign In to CHRONOVA');
  try {
    const res = await authService.login(dom.loginEmail.value, dom.loginPassword.value);
    if (!res.ok) {
      showAuthAlert(res.error, 'error');
    } else {
      dom.loginPassword.value = '';
    }
  } finally {
    setButtonLoading(dom.loginSubmitBtn, false, 'Signing in...', 'Sign In to CHRONOVA');
  }
}

async function handleRegisterSubmit(e) {
  e.preventDefault();
  showAuthAlert('');

  if (!authService) {
    showAuthAlert('Firebase is not configured yet. Follow FIREBASE_SETUP.md to add your config.', 'warning');
    return;
  }

  const emailErr = validateEmail(dom.registerEmail.value);
  if (emailErr) return showAuthAlert(emailErr, 'error');

  const passErr = validatePassword(dom.registerPassword.value, true);
  if (passErr) return showAuthAlert(passErr, 'error');

  const confirmErr = validateConfirmPassword(dom.registerPassword.value, dom.registerConfirm.value);
  if (confirmErr) return showAuthAlert(confirmErr, 'error');

  setButtonLoading(dom.registerSubmitBtn, true, 'Creating account...', 'Create CHRONOVA Account');
  try {
    const res = await authService.register(dom.registerEmail.value, dom.registerPassword.value);
    if (!res.ok) {
      showAuthAlert(res.error, 'error');
    } else {
      dom.registerPassword.value = '';
      dom.registerConfirm.value = '';
      if (res.verificationSent) {
        showAuthAlert(
          'Account created! Please check your inbox and Spam / Junk folder (verification emails sometimes land in Spam without a notification) to verify your email.',
          'success',
        );
      }
    }
  } finally {
    setButtonLoading(dom.registerSubmitBtn, false, 'Creating account...', 'Create CHRONOVA Account');
  }
}

async function handleForgotSubmit(e) {
  e.preventDefault();
  showAuthAlert('');

  if (!authService) {
    showAuthAlert('Firebase is not configured yet. Follow FIREBASE_SETUP.md to add your config.', 'warning');
    return;
  }

  const emailErr = validateEmail(dom.forgotEmail.value);
  if (emailErr) return showAuthAlert(emailErr, 'error');

  setButtonLoading(dom.forgotSubmitBtn, true, 'Sending reset link...', 'Send Reset Email');
  try {
    const res = await authService.sendPasswordReset(dom.forgotEmail.value);
    if (!res.ok) {
      showAuthAlert(res.error, 'error');
    } else {
      showAuthAlert(
        'If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.',
        'success',
      );
    }
  } finally {
    setButtonLoading(dom.forgotSubmitBtn, false, 'Sending reset link...', 'Send Reset Email');
  }
}

async function handleLogout() {
  closeAccountDropdown();
  closeMobileSidebar();

  if (state.mode === 'local-preview') {
    stopCloudSession();
    state.mode = 'loading';
    showAuthView('login');
    return;
  }

  if (!authService) return;
  stopCloudSession();
  const res = await authService.logout();
  if (!res.ok) {
    showToast('Sign Out Error', res.error, 'danger');
  } else {
    showToast('Signed Out', 'You have been signed out safely.', 'info');
  }
}

async function handleMigrationConfirm() {
  if (!state.pendingMigrationPlan || !state.user || !firestoreService) return;

  const { toImport } = state.pendingMigrationPlan;
  const keepBackup = dom.migrationKeepBackup.checked;

  setButtonLoading(dom.migrationConfirmBtn, true, 'Importing...', 'Import to Cloud');
  try {
    const result = await executeLocalMigration({
      uid: state.user.uid,
      eventsToImport: toImport,
      createCountdownFn: (uid, input) => firestoreService.createCountdown(uid, input),
    });

    if (result.ok) {
      if (!keepBackup) {
        clearAllEvents();
      }
      closeModal('migration-modal');
      state.pendingMigrationPlan = null;
      updateAccountUi();
      showToast(
        'Migration Complete',
        `Imported ${result.importedCount} countdown${result.importedCount === 1 ? '' : 's'} to Cloud Firestore${keepBackup ? ' (local backup preserved).' : '.'}`,
        'success',
      );
    } else {
      showToast(
        'Migration Partially Failed',
        `Imported ${result.importedCount}, failed ${result.failedCount}. Original LocalStorage records were preserved safely.`,
        'danger',
      );
    }
  } finally {
    setButtonLoading(dom.migrationConfirmBtn, false, 'Importing...', 'Import to Cloud');
  }
}

/* ---------- Event Binding ---------- */

function bindEvents() {
  // Auth mode switching
  dom.tabLogin.addEventListener('click', () => setAuthPanel('login'));
  dom.tabRegister.addEventListener('click', () => setAuthPanel('register'));
  dom.gotoForgotBtn.addEventListener('click', () => {
    dom.forgotEmail.value = dom.loginEmail.value;
    setAuthPanel('forgot');
  });
  dom.backToLoginBtn.addEventListener('click', () => setAuthPanel('login'));

  // Auth form submissions
  dom.loginForm.addEventListener('submit', (e) => void handleLoginSubmit(e));
  dom.registerForm.addEventListener('submit', (e) => void handleRegisterSubmit(e));
  dom.forgotForm.addEventListener('submit', (e) => void handleForgotSubmit(e));

  // Password visibility toggles
  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetInput = document.getElementById(btn.dataset.togglePassword);
      if (!targetInput) return;
      const showing = targetInput.type === 'text';
      targetInput.type = showing ? 'password' : 'text';
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      btn.style.color = showing ? '' : 'var(--color-glow)';
    });
  });

  // Email verification gate buttons
  dom.verifyCheckBtn.addEventListener('click', async () => {
    if (!authService) return;
    setButtonLoading(dom.verifyCheckBtn, true, 'Checking...', "I've Verified — Continue");
    try {
      const res = await authService.reloadCurrentUser();
      if (res.ok && res.user && res.user.emailVerified) {
        startCloudSession(res.user);
        showToast('Email Verified', 'Welcome to CHRONOVA Cloud Sync!', 'success');
      } else {
        showAuthAlert(
          'Email is not verified yet. Please click the verification link in your inbox or Spam / Junk folder first.',
          'warning',
        );
      }
    } finally {
      setButtonLoading(dom.verifyCheckBtn, false, 'Checking...', "I've Verified — Continue");
    }
  });

  dom.verifyResendBtn.addEventListener('click', async () => {
    if (!authService) return;
    setButtonLoading(dom.verifyResendBtn, true, 'Sending...', 'Resend Verification Email');
    try {
      const res = await authService.resendVerificationEmail();
      if (res.ok) {
        showAuthAlert('Verification email resent! Please check your inbox and spam folder.', 'success');
      } else {
        showAuthAlert(res.error, 'error');
      }
    } finally {
      setButtonLoading(dom.verifyResendBtn, false, 'Sending...', 'Resend Verification Email');
    }
  });

  dom.verifyLogoutBtn.addEventListener('click', () => void handleLogout());

  dom.bannerResendVerifyBtn.addEventListener('click', async () => {
    if (!authService) return;
    const res = await authService.resendVerificationEmail();
    if (res.ok) {
      showToast(
        'Verification Email Sent',
        'Check your inbox and Spam / Junk folder to verify your email.',
        'success',
      );
    } else {
      showToast('Verification Error', res.error, 'danger');
    }
  });

  // Local preview mode fallback button (only visible when Firebase placeholders exist)
  dom.localPreviewBtn.addEventListener('click', enterLocalPreviewMode);

  // Account menu dropdown
  dom.accountMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const opening = dom.accountDropdown.hidden;
    dom.accountDropdown.hidden = !opening;
    dom.accountMenuBtn.setAttribute('aria-expanded', String(opening));
  });

  document.addEventListener('click', (e) => {
    if (!dom.accountDropdown.hidden && !e.target.closest('.account-menu-wrap')) {
      closeAccountDropdown();
    }
  });

  dom.accountSettingsBtn.addEventListener('click', () => switchView('settings'));
  dom.accountMigrateBtn.addEventListener('click', () => {
    closeAccountDropdown();
    if (state.user) checkAndPromptMigration(state.user.uid, state.events, true);
  });
  dom.settingsMigrateBtn.addEventListener('click', () => {
    if (state.user) checkAndPromptMigration(state.user.uid, state.events, true);
  });

  dom.accountLogoutBtn.addEventListener('click', () => void handleLogout());
  dom.sidebarLogoutBtn.addEventListener('click', () => void handleLogout());
  dom.settingsLogoutBtn.addEventListener('click', () => void handleLogout());

  dom.migrationConfirmBtn.addEventListener('click', () => void handleMigrationConfirm());

  // Online / Offline & Visibility cleanup triggers
  window.addEventListener('online', () => {
    state.isOnline = true;
    if (state.mode === 'cloud' && state.user) {
      setSyncState('syncing');
      void runExpiredCleanupCheck(state.user.uid, state.events);
      showToast('Back Online', 'Cloud synchronization and pending cleanups resumed.', 'success');
    }
  });

  window.addEventListener('offline', () => {
    state.isOnline = false;
    if (state.mode === 'cloud') {
      setSyncState('offline');
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.mode === 'cloud' && state.user) {
      void runExpiredCleanupCheck(state.user.uid, state.events);
    }
  });

  // Workspace Navigation
  dom.navItems.forEach((item) => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      switchView(item.dataset.nav || 'dashboard');
    });
  });

  dom.mobileMenuBtn.addEventListener('click', () => {
    if (dom.sidebar.classList.contains('is-open')) closeMobileSidebar();
    else openMobileSidebar();
  });
  dom.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

  dom.topbarCreateBtn.addEventListener('click', openCreateModal);
  dom.heroCreateBtn.addEventListener('click', openCreateModal);

  // Filters & Search
  dom.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderDashboard();
  });

  dom.statusButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.statusFilter = btn.dataset.statusFilter || 'all';
      syncFilterControls();
      renderDashboard();
    });
  });

  dom.categoryFilter.addEventListener('change', (e) => {
    state.categoryFilter = e.target.value;
    renderDashboard();
  });

  dom.sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderDashboard();
  });

  // Delegated card click & keyboard handlers
  const handleCardAreaClick = (e) => {
    if (e.target.closest('[data-empty-create]')) return openCreateModal();
    if (e.target.closest('[data-reset-filters]')) {
      state.searchQuery = '';
      state.categoryFilter = 'all';
      state.statusFilter = 'all';
      syncFilterControls();
      renderDashboard();
      return;
    }

    const editBtn = e.target.closest('[data-edit-event]');
    if (editBtn) {
      e.stopPropagation();
      openEditModal(editBtn.dataset.editEvent);
      return;
    }

    const deleteBtn = e.target.closest('[data-delete-event]');
    if (deleteBtn) {
      e.stopPropagation();
      requestDeleteEvent(deleteBtn.dataset.deleteEvent);
      return;
    }

    const detailsTrigger = e.target.closest('[data-open-details]');
    if (detailsTrigger) {
      openDetailsModal(detailsTrigger.dataset.openDetails);
    }
  };

  const handleCardAreaKeydown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest('button')) return;
    const trigger = e.target.closest('[data-open-details]');
    if (trigger) {
      e.preventDefault();
      openDetailsModal(trigger.dataset.openDetails);
    }
  };

  dom.eventsContainer.addEventListener('click', handleCardAreaClick);
  dom.eventsContainer.addEventListener('keydown', handleCardAreaKeydown);
  dom.spotlightContainer.addEventListener('click', handleCardAreaClick);
  dom.spotlightContainer.addEventListener('keydown', handleCardAreaKeydown);

  // Create/Edit form
  dom.form.addEventListener('submit', (e) => void handleFormSubmit(e));
  dom.fieldDateTrigger.addEventListener('click', () => datePicker.open(dom.fieldDate.value));
  dom.fieldTimeTrigger.addEventListener('click', () => clockPicker.open(dom.fieldTime.value));
  dom.fieldTitle.addEventListener('input', () => {
    dom.titleCharCount.textContent = `${dom.fieldTitle.value.length}/80`;
  });
  dom.fieldDescription.addEventListener('input', () => {
    dom.descCharCount.textContent = `${dom.fieldDescription.value.length}/400`;
  });
  dom.fieldImage.addEventListener('input', updateImagePreview);
  dom.imagePreviewEl.addEventListener('error', () => {
    dom.imagePreviewWrapper.hidden = true;
  });

  // Details & Confirm modals
  dom.detailsEditBtn.addEventListener('click', () => {
    const id = state.detailsEventId;
    if (!id) return;
    closeModal('event-details-modal');
    openEditModal(id);
  });

  dom.detailsDeleteBtn.addEventListener('click', () => {
    const id = state.detailsEventId;
    if (!id) return;
    requestDeleteEvent(id);
  });

  dom.confirmActionBtn.addEventListener('click', () => {
    if (typeof state.confirmAction === 'function') {
      void state.confirmAction();
    }
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  [dom.formModal, dom.detailsModal, dom.confirmModal, dom.migrationModal].forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!dom.datePickerModal.hidden) datePicker.close();
    else if (!dom.clockPickerModal.hidden) clockPicker.close();
    else if (!dom.confirmModal.hidden) closeModal('confirm-modal');
    else if (!dom.migrationModal.hidden) closeModal('migration-modal');
    else if (!dom.formModal.hidden) closeModal('event-form-modal');
    else if (!dom.detailsModal.hidden) closeModal('event-details-modal');
    else if (!dom.accountDropdown.hidden) closeAccountDropdown();
    else if (dom.sidebar.classList.contains('is-open')) closeMobileSidebar();
  });

  // Settings
  dom.clockFormatButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const fmt = btn.dataset.clockFormat;
      if (fmt === '12h' || fmt === '24h') {
        updateSettings({ clockFormat: fmt });
        showToast('Clock Format Updated', `Now displaying ${fmt} time.`, 'info');
      }
    });
  });

  dom.themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const theme = btn.dataset.themeChoice;
      if (theme) {
        updateSettings({ theme });
        showToast('Theme Updated', 'Your visual preference has been saved.', 'info');
      }
    });
  });

  dom.glowToggle.addEventListener('change', (e) => {
    updateSettings({ ambientGlow: e.target.checked });
  });

  dom.clearAllBtn.addEventListener('click', requestClearAllData);
}

/* ---------- Bootstrap ---------- */

async function init() {
  applySettingsToDom();
  bindEvents();
  startLiveEngine();

  const fb = await initFirebase();
  state.firebaseConfigured = Boolean(fb.configured);

  if (!fb.ready) {
    dom.firebaseSetupNotice.hidden = false;
    dom.localPreviewBtn.hidden = false;
    if (fb.configured && fb.error) {
      showAuthAlert(`Unable to connect to Firebase: ${fb.error}`, 'error');
    }
    showAuthView('login');
    return;
  }

  dom.firebaseSetupNotice.hidden = true;
  dom.localPreviewBtn.hidden = true;

  authService = new AuthService({ auth: fb.auth, authSdk: fb.authSdk });
  firestoreService = new FirestoreCountdownService({ db: fb.db, firestoreSdk: fb.firestoreSdk });
  cleanupService = new ExpiredCleanupService({
    deleteDocFn: (uid, id) => firestoreService.deleteCountdown(uid, id),
  });

  authUnsubscribe = authService.onAuthChange((user) => {
    if (!user) {
      stopCloudSession();
      state.user = null;
      showAuthView('login');
      return;
    }

    state.user = user;

    if (REQUIRE_EMAIL_VERIFICATION && !user.emailVerified) {
      stopCloudSession();
      dom.verifyEmailAddress.textContent = user.email || '';
      showAuthView('verify');
      return;
    }

    startCloudSession(user);
  });

  window.addEventListener('beforeunload', () => {
    if (typeof authUnsubscribe === 'function') authUnsubscribe();
    stopCloudSession();
  });
}

void init();
