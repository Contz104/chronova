import {
  formatCreatedAt,
  formatTargetDate,
  formatTargetTime,
  getLocalTimezone,
  padUnit,
} from './timeEngine.js';

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function isValidHttpUrl(urlString) {
  if (!urlString) return true;
  try {
    const parsed = new URL(urlString);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildTimerHtml(eventId, breakdown, isLarge = false) {
  if (breakdown.isCompleted) {
    return `
      <div class="completed-banner ${isLarge ? 'completed-banner--lg' : ''}" data-countdown-id="${escapeHtml(eventId)}" data-completed="true">
        <span>EVENT COMPLETED</span>
        ${
          isLarge
            ? '<span class="completed-banner-sub">The target date and time has been reached.</span>'
            : ''
        }
      </div>
    `;
  }

  return `
    <div class="timer-grid ${isLarge ? 'timer-grid--lg' : ''}" data-countdown-id="${escapeHtml(eventId)}" data-completed="false" aria-label="Time remaining">
      <div class="timer-unit">
        <span class="timer-value" data-unit="days">${padUnit(breakdown.days)}</span>
        <span class="timer-label">Days</span>
      </div>
      <div class="timer-unit">
        <span class="timer-value" data-unit="hours">${padUnit(breakdown.hours)}</span>
        <span class="timer-label">Hours</span>
      </div>
      <div class="timer-unit">
        <span class="timer-value" data-unit="minutes">${padUnit(breakdown.minutes)}</span>
        <span class="timer-label">Minutes</span>
      </div>
      <div class="timer-unit timer-unit--seconds">
        <span class="timer-value" data-unit="seconds">${padUnit(breakdown.seconds)}</span>
        <span class="timer-label">Seconds</span>
      </div>
    </div>
  `;
}

export function buildSpotlightHtml(event, breakdown, clockFormat) {
  const targetDateStr = formatTargetDate(event.targetDate, event.targetTime);
  const targetTimeStr = formatTargetTime(event.targetDate, event.targetTime, clockFormat);

  return `
    <article class="spotlight-card" data-open-details="${escapeHtml(event.id)}" role="button" tabindex="0" aria-label="Open details for nearest upcoming countdown ${escapeHtml(event.title)}">
      <div class="spotlight-meta">
        <div class="spotlight-label">
          <span class="live-dot" aria-hidden="true"></span>
          <span>Next Upcoming Milestone · ${escapeHtml(event.category)}</span>
        </div>
        <h2 class="spotlight-title">${escapeHtml(event.title)}</h2>
        <p class="spotlight-desc">${escapeHtml(event.description || 'No description provided.')}</p>
        <div class="spotlight-target">
          <span class="spotlight-target-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            ${escapeHtml(targetDateStr)}
          </span>
          <span class="spotlight-target-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9"></circle>
              <polyline points="12 7 12 12 15.5 14"></polyline>
            </svg>
            ${escapeHtml(targetTimeStr)}
          </span>
        </div>
      </div>

      <div>
        ${buildTimerHtml(event.id, breakdown, true)}
      </div>
    </article>
  `;
}

export function buildEventCardHtml(event, breakdown, clockFormat, justCompleted = false) {
  const targetDateStr = formatTargetDate(event.targetDate, event.targetTime);
  const targetTimeStr = formatTargetTime(event.targetDate, event.targetTime, clockFormat);
  const statusLabel = breakdown.isCompleted ? 'Completed' : 'Active';
  const statusClass = breakdown.isCompleted ? 'badge-completed' : 'badge-active';

  const mediaHtml = event.imageUrl
    ? `
      <div class="event-card-media">
        <img src="${escapeHtml(event.imageUrl)}" alt="${escapeHtml(event.title)}" loading="lazy" data-fallback-hide />
        <div class="event-card-media-overlay"></div>
      </div>
    `
    : '<div class="event-card-accent-bar"></div>';

  return `
    <article
      class="event-card ${breakdown.isCompleted ? 'is-completed' : ''} ${justCompleted ? 'just-completed' : ''}"
      data-event-card="${escapeHtml(event.id)}"
      data-open-details="${escapeHtml(event.id)}"
      tabindex="0"
      role="button"
      aria-label="Open details for ${escapeHtml(event.title)}"
    >
      ${mediaHtml}
      <div class="event-card-body">
        <div class="event-card-badges">
          <span class="badge badge-category">${escapeHtml(event.category)}</span>
          <span class="badge ${statusClass}">${statusLabel}</span>
        </div>

        <h3 class="event-card-title">${escapeHtml(event.title)}</h3>
        <p class="event-card-desc">${escapeHtml(event.description || 'No description provided.')}</p>

        <div class="event-card-datetime">
          <span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            ${escapeHtml(targetDateStr)}
          </span>
          <span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9"></circle>
              <polyline points="12 7 12 12 15.5 14"></polyline>
            </svg>
            ${escapeHtml(targetTimeStr)}
          </span>
        </div>

        ${buildTimerHtml(event.id, breakdown, false)}

        <div class="event-card-footer">
          <span class="form-hint">Click card for details</span>
          <div class="event-card-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-edit-event="${escapeHtml(event.id)}" aria-label="Edit ${escapeHtml(event.title)}">
              Edit
            </button>
            <button type="button" class="btn btn-danger btn-sm" data-delete-event="${escapeHtml(event.id)}" aria-label="Delete ${escapeHtml(event.title)}">
              Delete
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

export function buildDetailsContentHtml(event, breakdown, clockFormat) {
  const targetDateStr = formatTargetDate(event.targetDate, event.targetTime);
  const targetTimeStr = formatTargetTime(event.targetDate, event.targetTime, clockFormat);
  const createdStr = formatCreatedAt(event.createdAt, clockFormat);
  const timezone = getLocalTimezone();
  const statusLabel = breakdown.isCompleted ? 'COMPLETED' : 'ACTIVE';
  const statusClass = breakdown.isCompleted ? 'badge-completed' : 'badge-active';

  const coverHtml = event.imageUrl
    ? `<img src="${escapeHtml(event.imageUrl)}" alt="${escapeHtml(event.title)}" class="details-cover" data-fallback-hide />`
    : '';

  return `
    ${coverHtml}
    <div class="modal-body">
      <div class="event-card-badges">
        <span class="badge badge-category">${escapeHtml(event.category)}</span>
        <span class="badge ${statusClass}">${statusLabel}</span>
      </div>

      <h3 class="spotlight-title">${escapeHtml(event.title)}</h3>

      ${buildTimerHtml(event.id, breakdown, true)}

      <div class="details-meta-grid">
        <div class="details-meta-item">
          <div class="details-meta-label">Target Date</div>
          <div class="details-meta-value">${escapeHtml(targetDateStr)}</div>
        </div>
        <div class="details-meta-item">
          <div class="details-meta-label">Target Time (${escapeHtml(timezone)})</div>
          <div class="details-meta-value">${escapeHtml(targetTimeStr)}</div>
        </div>
        <div class="details-meta-item">
          <div class="details-meta-label">Created On</div>
          <div class="details-meta-value">${escapeHtml(createdStr)}</div>
        </div>
        <div class="details-meta-item">
          <div class="details-meta-label">Event Status</div>
          <div class="details-meta-value">${statusLabel}</div>
        </div>
      </div>

      <div class="details-description-box">
        <div class="details-meta-label">What Will Happen</div>
        <p class="details-description-text">${escapeHtml(event.description || 'No description provided.')}</p>
      </div>
    </div>
  `;
}

export function buildEmptyStateHtml(hasAnyEvents) {
  if (!hasAnyEvents) {
    return `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <div class="empty-state-icon" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="9"></circle>
            <polyline points="12 7 12 12 15.5 14"></polyline>
          </svg>
        </div>
        <h3 class="empty-state-title">No Countdowns Yet</h3>
        <p class="empty-state-text">
          Create your first countdown event to watch the days, hours, minutes, and seconds tick down live in real time.
        </p>
        <button type="button" class="btn btn-primary" data-empty-create>
          Create New Countdown
        </button>
      </div>
    `;
  }

  return `
    <div class="empty-state" style="grid-column: 1 / -1;">
      <div class="empty-state-icon" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
      </div>
      <h3 class="empty-state-title">No Matching Countdowns</h3>
      <p class="empty-state-text">
        No countdown events match your current search or filter settings.
      </p>
      <button type="button" class="btn btn-secondary" data-reset-filters>
        Reset Filters
      </button>
    </div>
  `;
}

export function attachImageErrorFallbacks(rootElement) {
  const images = rootElement.querySelectorAll('img[data-fallback-hide]');
  images.forEach((img) => {
    img.addEventListener(
      'error',
      () => {
        const mediaWrapper = img.closest('.event-card-media');
        if (mediaWrapper) {
          mediaWrapper.outerHTML = '<div class="event-card-accent-bar"></div>';
        } else {
          img.hidden = true;
        }
      },
      { once: true },
    );
  });
}

export function showToast(title, description = '', type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type === 'danger' ? 'toast--danger' : ''} ${type === 'success' ? 'toast--success' : ''}`;
  toast.innerHTML = `
    <div class="toast-body">
      <div class="toast-title">${escapeHtml(title)}</div>
      ${description ? `<div class="toast-desc">${escapeHtml(description)}</div>` : ''}
    </div>
  `;

  container.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(12px)';
    toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
    window.setTimeout(() => toast.remove(), 200);
  }, 3600);
}
