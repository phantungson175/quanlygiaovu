// src/utils/dateUtils.js
// Tiện ích xử lý ngày tháng
import { format, differenceInMonths, differenceInCalendarDays, parseISO, isValid } from 'date-fns';
import { vi } from 'date-fns/locale';

/**
 * Format ngày thành dd/MM/yyyy
 */
export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = typeof dateStr === 'string' ? parseISO(dateStr) : new Date(dateStr);
    if (!isValid(d)) return '—';
    return format(d, 'dd/MM/yyyy');
  } catch {
    return '—';
  }
};

/**
 * Format timestamp Firestore thành dd/MM/yyyy HH:mm
 */
export const formatTimestamp = (ts) => {
  if (!ts) return '—';
  try {
    const d = ts.toDate ? ts.toDate() : (typeof ts.seconds === 'number' ? new Date(ts.seconds * 1000) : new Date(ts));
    if (!isValid(d)) return '—';
    return format(d, 'dd/MM/yyyy HH:mm', { locale: vi });
  } catch {
    return '—';
  }
};

/**
 * Tính số tháng còn lại từ ngày đưa vào sử dụng + khấu hao
 * @returns {number|null} số tháng còn lại (âm = đã hết hạn)
 */
export const getDepreciationMonthsLeft = (startDateStr, depreciationMonths) => {
  if (!startDateStr || !depreciationMonths) return null;
  const start = parseISO(startDateStr);
  const months = parseInt(depreciationMonths, 10);
  if (!isValid(start) || isNaN(months)) return null;
  const expiry = new Date(start);
  expiry.setMonth(expiry.getMonth() + months);
  const now = new Date();
  return differenceInMonths(expiry, now);
};

/**
 * Tính số tháng còn lại đến ngày kết thúc hợp đồng
 */
export const getContractMonthsLeft = (endDateStr) => {
  if (!endDateStr) return null;
  const end = parseISO(endDateStr);
  if (!isValid(end)) return null;
  const now = new Date();
  return differenceInMonths(end, now);
};

/**
 * Trả về class cảnh báo dựa trên số tháng còn lại
 */
export const getWarningRowClass = (monthsLeft, warningThreshold = 1) => {
  if (monthsLeft === null) return '';
  if (monthsLeft <= 0) return 'row-danger';
  if (monthsLeft <= warningThreshold) return 'row-warning';
  return '';
};

/**
 * Trả về badge status cho khấu hao tài sản
 */
export const getDepreciationBadge = (monthsLeft) => {
  if (monthsLeft === null) return { label: '—', variant: 'badge-default' };
  if (monthsLeft <= 0) return { label: 'Đã hết khấu hao', variant: 'badge-danger' };
  if (monthsLeft <= 1) return { label: `Sắp hết (${monthsLeft} tháng)`, variant: 'badge-warning' };
  return { label: `Còn ${monthsLeft} tháng`, variant: 'badge-success' };
};

/**
 * Trả về badge status cho hợp đồng chuyên gia
 */
export const getContractBadge = (monthsLeft) => {
  if (monthsLeft === null) return { label: '—', variant: 'badge-default' };
  if (monthsLeft <= 0) return { label: 'Đã hết hạn HĐ', variant: 'badge-danger' };
  if (monthsLeft <= 2) return { label: `Sắp hết hạn (${monthsLeft} tháng)`, variant: 'badge-warning' };
  return { label: `Còn ${monthsLeft} tháng`, variant: 'badge-success' };
};

/**
 * Tính số ngày còn lại đến hạn xử lý (âm = quá hạn, 0 = hôm nay)
 */
export const getDeadlineDaysLeft = (deadlineStr) => {
  if (!deadlineStr) return null;
  const target = typeof deadlineStr === 'string' ? parseISO(deadlineStr) : new Date(deadlineStr);
  if (!isValid(target)) return null;
  return differenceInCalendarDays(target, new Date());
};

/**
 * Trả về badge trạng thái hạn xử lý văn bản
 */
export const getDeadlineBadge = (daysLeft, isCompleted = false) => {
  if (daysLeft === null || isCompleted) return null;
  if (daysLeft < 0) return { label: `Quá hạn ${Math.abs(daysLeft)} ngày`, variant: 'badge-danger' };
  if (daysLeft === 0) return { label: 'Hạn hôm nay', variant: 'badge-danger' };
  if (daysLeft <= 2) return { label: `Còn ${daysLeft} ngày`, variant: 'badge-warning' };
  return null;
};

/**
 * Hôm nay dạng YYYY-MM-DD (dùng cho giá trị mặc định input date)
 */
export const todayStr = () => format(new Date(), 'yyyy-MM-dd');
