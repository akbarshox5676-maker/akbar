// Adversarial Security Rules Verification Cases (Reference Spec)
export const DIRTY_DOZEN_CASES = [
  { name: 'unauthenticated_read', expected: 'PERMISSION_DENIED' },
  { name: 'unauthenticated_write', expected: 'PERMISSION_DENIED' },
  { name: 'cross_user_pii_read', expected: 'PERMISSION_DENIED' },
  { name: 'uid_spoof_create', expected: 'PERMISSION_DENIED' },
  { name: 'unverified_email_write', expected: 'PERMISSION_DENIED' },
  { name: 'shadow_field_injection', expected: 'PERMISSION_DENIED' },
  { name: 'oversized_display_name', expected: 'PERMISSION_DENIED' },
  { name: 'invalid_rating_bounds', expected: 'PERMISSION_DENIED' },
  { name: 'immutable_field_update', expected: 'PERMISSION_DENIED' },
  { name: 'client_forged_timestamp', expected: 'PERMISSION_DENIED' },
  { name: 'invalid_path_id', expected: 'PERMISSION_DENIED' },
  { name: 'collection_list_scrape', expected: 'PERMISSION_DENIED' },
] as const;
