/**
 * 生成全局唯一 ID。
 * 优先使用标准 Web Crypto API；在局域网 HTTP 真机调试等非安全上下文中自动降级。
 */
export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 10);
  const extraPart = Math.random().toString(36).slice(2, 6);
  return `qn_${timestamp}_${randomPart}${extraPart}`;
}
