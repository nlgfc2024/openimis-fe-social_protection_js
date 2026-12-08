// Persisted values have already passed the service's validation. Criteria-only
// edits must not depend on validators for fields the user has not changed.
export function areBenefitPlanFieldsValid(savedPlan, editedPlan, validation = {}) {
  if (!editedPlan) return false;

  return ['code', 'name', 'beneficiaryDataSchema'].every((field) => (
    !editedPlan[field]
    || (savedPlan?.id && editedPlan[field] === savedPlan[field])
    || validation[field] === true
  ));
}

// A training programme's disqualification percentage (json_ext.training_disqualification_percentage)
// is unset or a number above 0 and at most 100: training completion and the attendance-grant rule
// refuse anything else. Like the backends, a numeric string is read as its number.
export function isDisqualificationPercentageValid(value) {
  if (value === undefined || value === null) return true;
  let number = value;
  if (typeof value === 'string') {
    if (!value.trim()) return true;
    number = Number(value.trim());
  } else if (typeof value !== 'number') {
    return false;
  }
  return Number.isFinite(number) && number > 0 && number <= 100;
}
