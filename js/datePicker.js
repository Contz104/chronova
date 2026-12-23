/**
 * CHRONOVA Futuristic Calendar Date Picker
 * Accurate month-length & leap-year grid, month/year quick-jump view,
 * today indicator, and quick relative date presets.
 */

import { padUnit } from './timeEngine.js';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export class ChronovaDatePicker {
  constructor({ modalEl, onConfirm }) {
    this.modalEl = modalEl;
    this.onConfirm = onConfirm;

    const today = new Date();
    this.selectedYear = today.getFullYear();
    this.selectedMonth = today.getMonth();
    this.selectedDay = today.getDate();

    this.viewYear = this.selectedYear;
    this.viewMonth = this.selectedMonth;
    this.viewMode = 'days'; // 'days' | 'months'

    this.elSelectedReadout = modalEl.querySelector('#date-selected-readout');
    this.elHeaderTitleBtn = modalEl.querySelector('#date-header-title-btn');
    this.elPrevBtn = modalEl.querySelector('#date-prev-btn');
    this.elNextBtn = modalEl.querySelector('#date-next-btn');
    this.elWeekdaysRow = modalEl.querySelector('#date-weekdays-row');
    this.elDaysGrid = modalEl.querySelector('#date-days-grid');
    this.elMonthsGrid = modalEl.querySelector('#date-months-grid');
    this.elPresets = modalEl.querySelectorAll('[data-date-preset]');
    this.elCancelBtn = modalEl.querySelector('#date-cancel-btn');
    this.elConfirmBtn = modalEl.querySelector('#date-confirm-btn');
    this.elCloseBtn = modalEl.querySelector('#date-close-btn');

    this.initWeekdays();
    this.bindEvents();
  }

  initWeekdays() {
    this.elWeekdaysRow.innerHTML = WEEKDAYS.map(
      (day) => `<span class="calendar-weekday">${day}</span>`,
    ).join('');
  }

  open(dateValue = '') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateValue || '').trim());
    if (match) {
      const y = Number(match[1]);
      const m = Number(match[2]) - 1;
      const d = Number(match[3]);
      const check = new Date(y, m, d);
      if (
        check.getFullYear() === y &&
        check.getMonth() === m &&
        check.getDate() === d
      ) {
        this.selectedYear = y;
        this.selectedMonth = m;
        this.selectedDay = d;
      }
    } else {
      const now = new Date();
      this.selectedYear = now.getFullYear();
      this.selectedMonth = now.getMonth();
      this.selectedDay = now.getDate();
    }

    this.viewYear = this.selectedYear;
    this.viewMonth = this.selectedMonth;
    this.viewMode = 'days';
    this.render();
    this.modalEl.hidden = false;
  }

  close() {
    this.modalEl.hidden = true;
  }

  getCanonicalValue() {
    return `${this.selectedYear}-${padUnit(this.selectedMonth + 1)}-${padUnit(this.selectedDay)}`;
  }

  setSelectedDate(year, month, day) {
    this.selectedYear = year;
    this.selectedMonth = month;
    this.selectedDay = day;
    this.viewYear = year;
    this.viewMonth = month;
    this.viewMode = 'days';
    this.render();
  }

  render() {
    // Selected date readout banner
    const selDateObj = new Date(this.selectedYear, this.selectedMonth, this.selectedDay);
    this.elSelectedReadout.textContent = new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(selDateObj);

    if (this.viewMode === 'months') {
      this.elHeaderTitleBtn.textContent = `${this.viewYear} ▴`;
      this.elWeekdaysRow.hidden = true;
      this.elDaysGrid.hidden = true;
      this.elMonthsGrid.hidden = false;
      this.renderMonthsGrid();
    } else {
      this.elHeaderTitleBtn.textContent = `${MONTH_NAMES[this.viewMonth]} ${this.viewYear} ▾`;
      this.elWeekdaysRow.hidden = false;
      this.elDaysGrid.hidden = false;
      this.elMonthsGrid.hidden = true;
      this.renderDaysGrid();
    }
  }

  renderDaysGrid() {
    const firstWeekday = new Date(this.viewYear, this.viewMonth, 1).getDay();
    const daysInMonth = new Date(this.viewYear, this.viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(this.viewYear, this.viewMonth, 0).getDate();

    const now = new Date();
    const todayY = now.getFullYear();
    const todayM = now.getMonth();
    const todayD = now.getDate();

    const cells = [];

    // Leading days from previous month
    for (let i = firstWeekday - 1; i >= 0; i -= 1) {
      const dayNum = daysInPrevMonth - i;
      const prevDate = new Date(this.viewYear, this.viewMonth - 1, dayNum);
      cells.push({
        year: prevDate.getFullYear(),
        month: prevDate.getMonth(),
        day: dayNum,
        outside: true,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({
        year: this.viewYear,
        month: this.viewMonth,
        day: d,
        outside: false,
      });
    }

    // Trailing days to keep consistent 42-cell (6-row) futuristic grid
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d += 1) {
      const nextDate = new Date(this.viewYear, this.viewMonth + 1, d);
      cells.push({
        year: nextDate.getFullYear(),
        month: nextDate.getMonth(),
        day: d,
        outside: true,
      });
    }

    this.elDaysGrid.innerHTML = cells
      .map((cell) => {
        const isSelected =
          cell.year === this.selectedYear &&
          cell.month === this.selectedMonth &&
          cell.day === this.selectedDay;
        const isToday =
          cell.year === todayY && cell.month === todayM && cell.day === todayD;

        const classes = ['calendar-day-btn'];
        if (cell.outside) classes.push('is-outside');
        if (isToday) classes.push('is-today');
        if (isSelected) classes.push('is-selected');

        return `
          <button
            type="button"
            class="${classes.join(' ')}"
            data-pick-year="${cell.year}"
            data-pick-month="${cell.month}"
            data-pick-day="${cell.day}"
            aria-pressed="${isSelected}"
          >${cell.day}</button>
        `;
      })
      .join('');
  }

  renderMonthsGrid() {
    this.elMonthsGrid.innerHTML = MONTH_SHORT.map((label, idx) => {
      const isCurrent =
        this.viewYear === this.selectedYear && idx === this.selectedMonth;
      return `
        <button
          type="button"
          class="calendar-month-btn ${isCurrent ? 'is-selected' : ''}"
          data-pick-month-only="${idx}"
        >${label}</button>
      `;
    }).join('');
  }

  bindEvents() {
    this.elPrevBtn.addEventListener('click', () => {
      if (this.viewMode === 'months') {
        this.viewYear -= 1;
      } else {
        const prev = new Date(this.viewYear, this.viewMonth - 1, 1);
        this.viewYear = prev.getFullYear();
        this.viewMonth = prev.getMonth();
      }
      this.render();
    });

    this.elNextBtn.addEventListener('click', () => {
      if (this.viewMode === 'months') {
        this.viewYear += 1;
      } else {
        const next = new Date(this.viewYear, this.viewMonth + 1, 1);
        this.viewYear = next.getFullYear();
        this.viewMonth = next.getMonth();
      }
      this.render();
    });

    this.elHeaderTitleBtn.addEventListener('click', () => {
      this.viewMode = this.viewMode === 'days' ? 'months' : 'days';
      this.render();
    });

    this.elDaysGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-day]');
      if (!btn) return;
      this.setSelectedDate(
        Number(btn.dataset.pickYear),
        Number(btn.dataset.pickMonth),
        Number(btn.dataset.pickDay),
      );
    });

    this.elDaysGrid.addEventListener('dblclick', (e) => {
      const btn = e.target.closest('[data-pick-day]');
      if (!btn) return;
      this.setSelectedDate(
        Number(btn.dataset.pickYear),
        Number(btn.dataset.pickMonth),
        Number(btn.dataset.pickDay),
      );
      const val = this.getCanonicalValue();
      this.close();
      this.onConfirm(val);
    });

    this.elMonthsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-month-only]');
      if (!btn) return;
      this.viewMonth = Number(btn.dataset.pickMonthOnly);
      this.viewMode = 'days';
      this.render();
    });

    this.elPresets.forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.datePreset;
        const d = new Date();
        if (preset === 'tomorrow') d.setDate(d.getDate() + 1);
        else if (preset === '7d') d.setDate(d.getDate() + 7);
        else if (preset === '30d') d.setDate(d.getDate() + 30);
        else if (preset === '1y') d.setFullYear(d.getFullYear() + 1);

        this.setSelectedDate(d.getFullYear(), d.getMonth(), d.getDate());
      });
    });

    this.elCancelBtn.addEventListener('click', () => this.close());
    this.elCloseBtn.addEventListener('click', () => this.close());
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });

    this.elConfirmBtn.addEventListener('click', () => {
      const val = this.getCanonicalValue();
      this.close();
      this.onConfirm(val);
    });
  }
}
