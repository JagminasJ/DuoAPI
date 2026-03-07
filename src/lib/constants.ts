export const USER_STATUS = {
  ACTIVE: "active",
  BYPASS: "bypass",
  DISABLED: "disabled",
  LOCKED_OUT: "locked_out",
} as const;

export const GROUP_STATUS = {
  ACTIVE: "active",
  BYPASS: "bypass",
  DISABLED: "disabled",
} as const;

export const QUEUE_JOB_TYPE = {
  SYNC: "sync",
  REMEDIATION: "remediation",
} as const;

export const QUEUE_STATUS = {
  PENDING: "pending",
  RUNNING: "running",
  COMPLETED: "completed",
  FAILED: "failed",
} as const;

export const REMEDIATION_TYPE = {
  CLEAR_USER_BYPASS: "clear_user_bypass",
  CLEAR_GROUP_BYPASS: "clear_group_bypass",
  TRASH_USER: "trash_user",
  CLEAR_GROUP_DISABLED: "clear_group_disabled",
} as const;

export const REMEDIATION_STATUS = {
  PENDING: "pending",
  RUNNING: "running",
  COMPLETED: "completed",
  FAILED: "failed",
} as const;
