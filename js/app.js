import { ChronovaClockPicker } from './clockPicker.js?v=2.2';
import { EVENT_CATEGORIES } from './config.js?v=2.2';
import { ChronovaDatePicker } from './datePicker.js?v=2.2';
import {
  clearAllEvents,
  generateId,
  loadEvents,
  loadSettings,
  saveEvents,
  saveSettings,
} from './storage.js?v=2.2';
import {
  formatLiveClock,
  formatTargetDate,
  formatTargetTime,
  getCountdownBreakdown,
  getDefaultFutureInputs,
  getLocalTimezone,
  padUnit,
  parseLocalDateTime,
} from './timeEngine.js?v=2.2';
import {
  attachImageErrorFallbacks,
  buildDetailsContentHtml,
  buildEmptyStateHtml,
  buildEventCardHtml,
  buildSpotlightHtml,
  isValidHttpUrl,
  showToast,
} from './ui.js?v=2.2';

const state = {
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

const dom = {
  sidebar: document.getElementById('sidebar'),
  sidebarBackdrop: document.getElementById('sidebar-backdrop'),
  mobileMenuBtn: document.getElementById('mobile-menu-btn'),

  navItems: document.querySelectorAll('[data-nav]'),
  navCountTotal: document.getElementById('nav-count-total'),
  navCountActive: document.getElementById('nav-count-active'),
  navCountCompleted: document.getElementById('nav-count-completed'),

  sidebarLiveTime: document.getElementById('sidebar-live-time'),
  sidebarLiveDate: document.getElementById('sidebar-live-date'),
  topbarLiveTime: document.getElementById('topbar-live-time'),
  topbarLiveDate: document.getElementById('topbar-live-date'),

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

  searchInput: document.getElementById('search-input'),
  statusButtons: document.querySelectorAll('[data-status-filter]'),
  categoryFilter: document.getElementById('category-filter'),
  sortSelect: document.getElementById('sort-select'),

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

/* ---------- Settings & Theme ---------- */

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

function switchView(targetNav) {
  state.activeNav = targetNav;
  closeMobileSidebar();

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
    targetMs: parseLocalDateTime(event.targetDate, event.targetTime),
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
    // Default: Nearest target date (active events soonest first, then completed newest first)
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
  dom.storageSummaryText.textContent =
    count === 0
      ? 'LocalStorage currently holds 0 saved countdowns on this browser.'
      : `LocalStorage currently stores ${count} countdown${count === 1 ? '' : 's'} on this browser.`;
}

function renderDashboard() {
  const nowMs = Date.now();
  const { annotated, filtered } = computeFilteredEvents(nowMs);
  const nearest = updateStatsAndBadges(annotated);

  // Sync completed ID tracking
  annotated.forEach(({ event, breakdown }) => {
    if (breakdown.isCompleted) {
      state.completedIds.add(event.id);
    } else {
      state.completedIds.delete(event.id);
    }
  });

  // Render Nearest Upcoming Spotlight on Dashboard / Upcoming view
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

/* ---------- Live 1-Second Clock & In-Place Countdown Ticker ---------- */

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
      // Update all visible live timer blocks for this event smoothly in place
      const safeId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(event.id) : event.id;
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
    renderDashboard();
    newlyCompleted.forEach((ev) => {
      showToast('EVENT COMPLETED', `"${ev.title}" has reached zero!`, 'success');
    });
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
  if (modalId === 'event-details-modal') {
    state.detailsEventId = null;
  }
  if (modalId === 'confirm-modal') {
    state.confirmAction = null;
  }

  const anyOpen = [dom.formModal, dom.detailsModal, dom.confirmModal].some(
    (m) => m && !m.hidden,
  );
  if (!anyOpen) {
    document.body.style.overflow = '';
  }
}

function closeAllModals() {
  closeModal('confirm-modal');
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

function handleFormSubmit(e) {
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

  if (targetDate && targetTime && Number.isNaN(parseLocalDateTime(targetDate, targetTime))) {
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

  const nowIso = new Date().toISOString();

  if (existingId) {
    const nextEvents = state.events.map((ev) =>
      ev.id === existingId
        ? {
            ...ev,
            title,
            description,
            targetDate,
            targetTime,
            category,
            imageUrl,
            updatedAt: nowIso,
          }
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
    if (state.activeNav === 'settings') {
      switchView('dashboard');
    } else {
      renderAll();
    }
    showToast('Countdown Created', `"${title}" is now ticking live.`, 'success');
  }
}

/* ---------- Details & Confirmation Actions ---------- */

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

  state.confirmAction = () => {
    const nextEvents = state.events.filter((item) => item.id !== eventId);
    const saved = saveEvents(nextEvents);
    if (!saved.ok) {
      showToast('Delete Failed', saved.error, 'danger');
      return;
    }
    state.events = nextEvents;
    state.completedIds.delete(eventId);
    if (state.detailsEventId === eventId) {
      closeModal('event-details-modal');
    }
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

  dom.confirmTitle.textContent = 'Clear All Countdown Data?';
  dom.confirmMessage.textContent = `This will permanently delete all ${state.events.length} saved countdowns from your browser LocalStorage. Are you sure?`;
  dom.confirmActionBtn.textContent = 'Clear Everything';

  state.confirmAction = () => {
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

/* ---------- Event Listeners ---------- */

function bindEvents() {
  // Navigation
  dom.navItems.forEach((item) => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      switchView(item.dataset.nav || 'dashboard');
    });
  });

  // Mobile sidebar
  dom.mobileMenuBtn.addEventListener('click', () => {
    if (dom.sidebar.classList.contains('is-open')) {
      closeMobileSidebar();
    } else {
      openMobileSidebar();
    }
  });
  dom.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

  // Create buttons
  dom.topbarCreateBtn.addEventListener('click', openCreateModal);
  dom.heroCreateBtn.addEventListener('click', openCreateModal);

  // Search, status toggle, category filter, sort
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

  // Delegated click & keyboard handlers for Spotlight and Events Grid
  const handleCardAreaClick = (e) => {
    const emptyCreateBtn = e.target.closest('[data-empty-create]');
    if (emptyCreateBtn) {
      openCreateModal();
      return;
    }

    const resetBtn = e.target.closest('[data-reset-filters]');
    if (resetBtn) {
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

  // Form events
  dom.form.addEventListener('submit', handleFormSubmit);
  dom.fieldDateTrigger.addEventListener('click', () => {
    datePicker.open(dom.fieldDate.value);
  });
  dom.fieldTimeTrigger.addEventListener('click', () => {
    clockPicker.open(dom.fieldTime.value);
  });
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

  // Details modal action buttons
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

  // Confirm modal action
  dom.confirmActionBtn.addEventListener('click', () => {
    if (typeof state.confirmAction === 'function') {
      state.confirmAction();
    }
  });

  // Close modal buttons & overlay clicks
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  [dom.formModal, dom.detailsModal, dom.confirmModal].forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeModal(overlay.id);
      }
    });
  });

  // Global Escape key handler
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!dom.datePickerModal.hidden) {
        datePicker.close();
      } else if (!dom.clockPickerModal.hidden) {
        clockPicker.close();
      } else if (!dom.confirmModal.hidden) {
        closeModal('confirm-modal');
      } else if (!dom.formModal.hidden) {
        closeModal('event-form-modal');
      } else if (!dom.detailsModal.hidden) {
        closeModal('event-details-modal');
      } else if (dom.sidebar.classList.contains('is-open')) {
        closeMobileSidebar();
      }
    }
  });

  // Settings controls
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

function init() {
  state.events = loadEvents();
  applySettingsToDom();
  bindEvents();
  renderAll();
  startLiveEngine();
}

init();
