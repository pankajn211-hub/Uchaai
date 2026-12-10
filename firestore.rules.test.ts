/**
 * Security rules test suite covering the "Dirty Dozen" adversarial payloads
 * documented in security_spec.md. Designed to run against @firebase/rules-unit-testing
 * with the Firebase Firestore Emulator.
 */
export interface DirtyDozenCase {
  id: string;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  description: string;
}

export const DIRTY_DOZEN_TEST_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    name: 'Admin Privilege Escalation',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'User attempts to register with role: "admin". Rejected by role enum allowlist.',
  },
  {
    id: 'DD-02',
    name: 'Self-Verifying Host Profile',
    collection: 'hosts',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Host sets verificationStatus: "approved" on create. Only "pending" is permitted.',
  },
  {
    id: 'DD-03',
    name: 'Ghost Field Shadow Update',
    collection: 'homestays',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Host injects undocumented field adminApproved: true alongside valid price update.',
  },
  {
    id: 'DD-04',
    name: 'Email Spoofing Without Verification',
    collection: 'admins',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'Token carries admin email claim with email_verified: false.',
  },
  {
    id: 'DD-05',
    name: 'Cross-User PII Read',
    collection: 'users/{uid}/private',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    description: 'Non-owner authenticated user tries to read another user private PII doc.',
  },
  {
    id: 'DD-06',
    name: 'Booking Status Shortcutting',
    collection: 'bookings',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Traveller attempts to create a booking already marked status: "confirmed".',
  },
  {
    id: 'DD-07',
    name: 'Terminal Booking Mutation',
    collection: 'bookings',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Host or traveller attempts to revert a "completed" or "cancelled" booking.',
  },
  {
    id: 'DD-08',
    name: 'Orphaned Room Injection',
    collection: 'rooms',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'User creates room referencing non-existent or another host homestayId.',
  },
  {
    id: 'DD-09',
    name: 'Unauthorized Message Snooping',
    collection: 'conversations/{id}/messages',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'Third-party user attempts to read messages in another conversation.',
  },
  {
    id: 'DD-10',
    name: 'Fake Review Without Completed Stay',
    collection: 'reviews',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'User attempts to submit review for a booking in "pending" state.',
  },
  {
    id: 'DD-11',
    name: 'ID Poisoning',
    collection: 'homestays',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Attacker attempts document creation with >128 char or special-char ID.',
  },
  {
    id: 'DD-12',
    name: 'Blanket Collection Scraping',
    collection: 'bookings',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'Unscoped query listing all bookings across the platform.',
  },
];
