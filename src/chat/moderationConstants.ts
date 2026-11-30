export const REPORT_REASONS = [
  'spam',
  'harassment',
  'hate',
  'sexual_content',
  'violence',
  'other',
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_OPTIONS: Array<{
  value: ReportReason;
  label: string;
}> = [
  {value: 'spam', label: 'Spam'},
  {value: 'harassment', label: 'Harassment'},
  {value: 'hate', label: 'Hate speech'},
  {value: 'sexual_content', label: 'Sexual content'},
  {value: 'violence', label: 'Violence or threats'},
  {value: 'other', label: 'Other'},
];

export function reportReasonLabel(reason: string): string {
  return (
    REPORT_REASON_OPTIONS.find(option => option.value === reason)?.label ||
    reason
  );
}

const PROTECTED_ADMIN_ROLES = new Set(['admin', 'super_admin']);

export function memberHasAdminRole(
  roles?: Array<{code: string; name: string} | string> | null,
): boolean {
  if (!roles?.length) return false;
  return roles.some(role => {
    const code = typeof role === 'string' ? role : role?.code;
    return Boolean(
      code && PROTECTED_ADMIN_ROLES.has(String(code).toLowerCase()),
    );
  });
}
