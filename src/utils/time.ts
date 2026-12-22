function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function getStartOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function formatTimeHHmm(timestamp: number): string {
  const date = new Date(timestamp);
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatDateYYYYMMDD(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatFullDateTime(timestamp: number): string {
  return `${formatDateYYYYMMDD(timestamp)} ${formatTimeHHmm(timestamp)}`;
}

/**
 * 格式化相对时间：
 * - < 1 分钟：刚刚
 * - < 60 分钟：X分钟前
 * - 今天：今天 HH:mm
 * - 昨天：昨天 HH:mm
 * - 更早：YYYY-MM-DD
 */
export function formatRelativeTime(timestamp: number, now: number = Date.now()): string {
  const diff = now - timestamp;

  if (diff < 60_000) {
    return '刚刚';
  }

  if (diff < 3_600_000) {
    const minutes = Math.floor(diff / 60_000);
    return `${minutes}分钟前`;
  }

  const targetDate = new Date(timestamp);
  const nowDate = new Date(now);
  const startOfToday = getStartOfDay(nowDate);
  const startOfYesterday = startOfToday - 86_400_000;
  const targetTime = targetDate.getTime();

  if (targetTime >= startOfToday) {
    return `今天 ${formatTimeHHmm(timestamp)}`;
  }

  if (targetTime >= startOfYesterday) {
    return `昨天 ${formatTimeHHmm(timestamp)}`;
  }

  return formatDateYYYYMMDD(timestamp);
}
