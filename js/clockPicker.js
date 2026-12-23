/**
 * CHRONOVA Futuristic Analog Clock Time Picker
 * Supports 12h & 24h modes, click & pointer-drag selection on a glowing clock dial,
 * auto-transition from hour -> minute, and quick time presets.
 */

import { padUnit } from './timeEngine.js';

export class ChronovaClockPicker {
  constructor({ modalEl, onConfirm, getClockFormat }) {
    this.modalEl = modalEl;
    this.onConfirm = onConfirm;
    this.getClockFormat = getClockFormat;

    this.mode = 'hours'; // 'hours' | 'minutes'
    this.hours24 = 20;
    this.minutes = 0;
    this.isDragging = false;

    this.elHourBtn = modalEl.querySelector('#clock-readout-hour');
    this.elMinBtn = modalEl.querySelector('#clock-readout-minute');
    this.elPeriodWrap = modalEl.querySelector('#clock-period-toggle');
    this.elAmBtn = modalEl.querySelector('#clock-period-am');
    this.elPmBtn = modalEl.querySelector('#clock-period-pm');
    this.elModeHint = modalEl.querySelector('#clock-mode-hint');
    this.elDial = modalEl.querySelector('#clock-dial');
    this.elHand = modalEl.querySelector('#clock-hand');
    this.elNumbers = modalEl.querySelector('#clock-numbers');
    this.elCancelBtn = modalEl.querySelector('#clock-cancel-btn');
    this.elConfirmBtn = modalEl.querySelector('#clock-confirm-btn');
    this.elCloseBtn = modalEl.querySelector('#clock-close-btn');
    this.elPresets = modalEl.querySelectorAll('[data-clock-preset]');

    this.bindEvents();
  }

  get is24h() {
    return this.getClockFormat() === '24h';
  }

  open(timeValue = '20:00') {
    const match = /^(\d{2}):(\d{2})/.exec(String(timeValue || '').trim());
    if (match) {
      this.hours24 = Math.min(23, Math.max(0, Number(match[1])));
      this.minutes = Math.min(59, Math.max(0, Number(match[2])));
    } else {
      const now = new Date();
      this.hours24 = now.getHours();
      this.minutes = now.getMinutes();
    }

    this.mode = 'hours';
    this.render();
    this.modalEl.hidden = false;
  }

  close() {
    this.isDragging = false;
    this.modalEl.hidden = true;
  }

  getCanonicalValue() {
    return `${padUnit(this.hours24)}:${padUnit(this.minutes)}`;
  }

  setMode(nextMode) {
    this.mode = nextMode;
    this.render();
  }

  setPeriod(period) {
    const isPm = this.hours24 >= 12;
    if (period === 'AM' && isPm) {
      this.hours24 -= 12;
    } else if (period === 'PM' && !isPm) {
      this.hours24 += 12;
    }
    this.render();
  }

  render() {
    const is24 = this.is24h;
    const isPm = this.hours24 >= 12;
    const displayHour = is24
      ? padUnit(this.hours24)
      : padUnit(this.hours24 % 12 === 0 ? 12 : this.hours24 % 12);

    this.elHourBtn.textContent = displayHour;
    this.elMinBtn.textContent = padUnit(this.minutes);

    this.elHourBtn.classList.toggle('is-active', this.mode === 'hours');
    this.elMinBtn.classList.toggle('is-active', this.mode === 'minutes');

    this.elPeriodWrap.hidden = is24;
    if (!is24) {
      this.elAmBtn.classList.toggle('is-active', !isPm);
      this.elPmBtn.classList.toggle('is-active', isPm);
    }

    this.elModeHint.textContent =
      this.mode === 'hours'
        ? is24
          ? 'Select hour (outer: 13–00 · inner: 01–12)'
          : 'Select hour on the clock dial'
        : 'Click or drag around the dial to pick minutes';

    this.renderDialNumbers();
    this.renderHand();
  }

  renderDialNumbers() {
    const is24 = this.is24h;
    const items = [];

    if (this.mode === 'hours') {
      if (is24) {
        // Outer ring: 00, 13..23
        for (let i = 0; i < 12; i += 1) {
          const val = i === 0 ? 0 : i + 12;
          items.push({
            label: padUnit(val),
            angleDeg: i * 30,
            radiusPct: 40,
            active: this.hours24 === val,
            inner: false,
          });
        }
        // Inner ring: 12, 1..11
        for (let i = 0; i < 12; i += 1) {
          const val = i === 0 ? 12 : i;
          items.push({
            label: String(val),
            angleDeg: i * 30,
            radiusPct: 26,
            active: this.hours24 === val,
            inner: true,
          });
        }
      } else {
        const current12 = this.hours24 % 12 === 0 ? 12 : this.hours24 % 12;
        for (let i = 0; i < 12; i += 1) {
          const val = i === 0 ? 12 : i;
          items.push({
            label: String(val),
            angleDeg: i * 30,
            radiusPct: 39,
            active: current12 === val,
            inner: false,
          });
        }
      }
    } else {
      for (let i = 0; i < 12; i += 1) {
        const val = i * 5;
        items.push({
          label: padUnit(val),
          angleDeg: i * 30,
          radiusPct: 39,
          active: this.minutes === val,
          inner: false,
        });
      }
    }

    this.elNumbers.innerHTML = items
      .map((item) => {
        const rad = ((item.angleDeg - 90) * Math.PI) / 180;
        const x = 50 + item.radiusPct * Math.cos(rad);
        const y = 50 + item.radiusPct * Math.sin(rad);
        return `
          <span
            class="clock-number ${item.active ? 'is-selected' : ''} ${item.inner ? 'is-inner' : ''}"
            style="left:${x.toFixed(2)}%; top:${y.toFixed(2)}%;"
            aria-hidden="true"
          >${item.label}</span>
        `;
      })
      .join('');
  }

  renderHand() {
    let angleDeg = 0;
    let isInner = false;
    let isExactStep = true;

    if (this.mode === 'hours') {
      if (this.is24h) {
        isInner = this.hours24 >= 1 && this.hours24 <= 12;
        angleDeg = (this.hours24 % 12) * 30;
      } else {
        angleDeg = (this.hours24 % 12) * 30;
      }
    } else {
      angleDeg = this.minutes * 6;
      isExactStep = this.minutes % 5 === 0;
    }

    this.elHand.style.transform = `translate(-50%, -100%) rotate(${angleDeg}deg)`;
    this.elHand.classList.toggle('is-inner', isInner);
    this.elHand.classList.toggle('is-between', !isExactStep);
  }

  updateFromPointer(clientX, clientY) {
    const rect = this.elDial.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;

    // 0 deg at 12 o'clock, clockwise 0..360
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;

    if (this.mode === 'hours') {
      const step = Math.round(deg / 30) % 12; // 0 = 12 o'clock
      if (this.is24h) {
        const distRatio = Math.hypot(dx, dy) / (rect.width / 2);
        const pickedInner = distRatio < 0.66;
        if (pickedInner) {
          this.hours24 = step === 0 ? 12 : step;
        } else {
          this.hours24 = step === 0 ? 0 : step + 12;
        }
      } else {
        const isPm = this.hours24 >= 12;
        const base12 = step; // 0..11
        this.hours24 = isPm ? base12 + 12 : base12;
      }
    } else {
      this.minutes = Math.round(deg / 6) % 60;
    }

    this.render();
  }

  bindEvents() {
    this.elHourBtn.addEventListener('click', () => this.setMode('hours'));
    this.elMinBtn.addEventListener('click', () => this.setMode('minutes'));
    this.elAmBtn.addEventListener('click', () => this.setPeriod('AM'));
    this.elPmBtn.addEventListener('click', () => this.setPeriod('PM'));

    this.elDial.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.isDragging = true;
      this.elDial.setPointerCapture(e.pointerId);
      this.updateFromPointer(e.clientX, e.clientY);
    });

    this.elDial.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      this.updateFromPointer(e.clientX, e.clientY);
    });

    const handlePointerEnd = (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (this.elDial.hasPointerCapture(e.pointerId)) {
        this.elDial.releasePointerCapture(e.pointerId);
      }
      // Smooth auto-advance from hours -> minutes after releasing
      if (this.mode === 'hours') {
        window.setTimeout(() => {
          if (!this.modalEl.hidden && this.mode === 'hours') {
            this.setMode('minutes');
          }
        }, 160);
      }
    };

    this.elDial.addEventListener('pointerup', handlePointerEnd);
    this.elDial.addEventListener('pointercancel', handlePointerEnd);

    // Quick presets
    this.elPresets.forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.clockPreset;
        if (preset === 'now') {
          const now = new Date();
          this.hours24 = now.getHours();
          this.minutes = now.getMinutes();
        } else {
          const [h, m] = preset.split(':').map(Number);
          if (!Number.isNaN(h) && !Number.isNaN(m)) {
            this.hours24 = h;
            this.minutes = m;
          }
        }
        this.render();
      });
    });

    this.elCancelBtn.addEventListener('click', () => this.close());
    this.elCloseBtn.addEventListener('click', () => this.close());
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });

    this.elConfirmBtn.addEventListener('click', () => {
      const value = this.getCanonicalValue();
      this.close();
      this.onConfirm(value);
    });
  }
}
