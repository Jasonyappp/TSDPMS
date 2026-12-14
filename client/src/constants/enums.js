// Labels for the enum values of the data dictionary
// (same values as server/src/constants/enums.js).
export const USER_STATUS_LABEL = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
}

export const PENALTY_TYPE_LABEL = {
  FINE: 'Fine',
  REPRIMAND: 'Reprimand',
  BARRED: 'Barred',
  REFERRED: 'Referred',
}

export const PENALTY_STATUS_LABEL = {
  UNPAID: 'Unpaid',
  PAID: 'Paid',
  WAIVED: 'Waived',
  NOT_APPLICABLE: 'Not applicable',
}

export const PENALTY_STATUS_BADGE = {
  UNPAID: 'text-bg-warning',
  PAID: 'text-bg-success',
  WAIVED: 'text-bg-info',
  NOT_APPLICABLE: 'text-bg-light border',
}

export const OFFENCE_STATUS_LABEL = {
  OPEN: 'Open',
  UNDER_APPEAL: 'Under appeal',
  RESOLVED: 'Resolved',
  CANCELLED: 'Cancelled',
}

export const OFFENCE_STATUS_BADGE = {
  OPEN: 'text-bg-primary',
  UNDER_APPEAL: 'text-bg-warning',
  RESOLVED: 'text-bg-success',
  CANCELLED: 'text-bg-secondary',
}
