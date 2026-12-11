import {
  autoCloseExpiredSessions,
  createNonOverlappingCronTask,
  deleteStalePendingEnrollments,
  expireOtpCodes,
  purgeRetainedStudentData,
  runQueueNoShowSweep,
} from '../src/utils/scheduled-jobs';

export default {
  'queue-no-show-sweep': {
    task: createNonOverlappingCronTask('queue-no-show-sweep', runQueueNoShowSweep),
    options: { rule: '*/15 * * * * *' },
  },
  'expire-otp-codes': {
    task: createNonOverlappingCronTask('expire-otp-codes', expireOtpCodes),
    options: { rule: '0 * * * * *' },
  },
  'auto-close-attendance-sessions': {
    task: createNonOverlappingCronTask('auto-close-attendance-sessions', autoCloseExpiredSessions),
    options: { rule: '0 * * * * *' },
  },
  'delete-stale-pending-enrollments': {
    task: createNonOverlappingCronTask('delete-stale-pending-enrollments', deleteStalePendingEnrollments),
    options: { rule: '0 */5 * * * *' },
  },
  'purge-retained-student-data': {
    task: createNonOverlappingCronTask('purge-retained-student-data', purgeRetainedStudentData),
    options: { rule: '0 */15 * * * *' },
  },
};
