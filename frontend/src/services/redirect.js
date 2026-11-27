/** Only follow in-site redirect targets (blocks open-redirect tricks like //evil.com). */
export const safeNext = (value) => (value && value.startsWith('/') && !value.startsWith('//') ? value : '/');
