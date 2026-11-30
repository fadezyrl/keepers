import {
  REPORT_REASONS,
  REPORT_REASON_OPTIONS,
  memberHasAdminRole,
  reportReasonLabel,
} from '../src/chat/moderationConstants';

describe('chat moderation constants', () => {
  it('exposes Apple-oriented standard report reasons', () => {
    expect(REPORT_REASONS).toEqual([
      'spam',
      'harassment',
      'hate',
      'sexual_content',
      'violence',
      'other',
    ]);
    expect(REPORT_REASON_OPTIONS).toHaveLength(REPORT_REASONS.length);
  });

  it('maps reason codes to labels', () => {
    expect(reportReasonLabel('sexual_content')).toBe('Sexual content');
    expect(reportReasonLabel('custom')).toBe('custom');
  });

  it('detects protected admin roles', () => {
    expect(memberHasAdminRole([{code: 'admin', name: 'Admin'}])).toBe(true);
    expect(memberHasAdminRole(['super_admin'])).toBe(true);
    expect(memberHasAdminRole([{code: 'member', name: 'Member'}])).toBe(false);
    expect(memberHasAdminRole([])).toBe(false);
  });
});
