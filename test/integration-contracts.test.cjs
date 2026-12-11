const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const translations = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/translations/en.json')));
test('default module translations use Program rather than Malawi-specific phase wording', () => {
  const approval = translations['socialProtection.benefitPlan.update.submittedForApproval'];
  assert.equal(approval.includes('Program'), true);
  assert.equal(/\bphase\b/i.test(approval), false);
});

test('the Program page has no eligibility criteria section', () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, '../src/components', file), 'utf8');
  assert.equal(fs.existsSync(path.join(__dirname, '../src/components/BenefitPlanEligibilityCriteriaPanel.js')), false);
  for (const file of ['BenefitPlanHeadPanel.js', 'BenefitPlanBeneficiariesTabPanel.js']) {
    assert.equal(read(file).includes('EligibilityCriteria'), false, file);
  }
  assert.equal(Object.keys(translations).some((key) => key.includes('eligibilityRules')), false);
});

test('beneficiaries are one list with the Phase actions in its header', () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');
  const tabPanel = read('components/BenefitPlanBeneficiariesTabPanel.js');
  assert.equal(tabPanel.includes('BeneficiaryTabPanel'), false);
  assert.equal(tabPanel.includes('extraActions={beneficiaryActions}'), true);
  for (const file of ['components/BenefitPlanBeneficiariesSearcher.js', 'components/BenefitPlanGroupBeneficiariesSearcher.js']) {
    assert.equal(read(file).includes('}, ...extraActions]}'), true, file);
  }
  for (const file of ['components/BenefitPlanBeneficiariesFilter.js', 'components/BenefitPlanGroupBeneficiariesFilter.js']) {
    assert.equal(read(file).includes("{eligibilityStatuses.includes(status || filterValue('status')) && ("), true, file);
  }
  assert.equal(read('index.js').includes('BenefitPlanBeneficiariesListTab'), false);
});

test('only the group beneficiary export requests Phase summary rows', () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');
  const dialog = read('dialogs/EnrolmentExportDialog.js');
  assert.equal(dialog.includes("allowSummaryOnly && summaryOnly ? ['phaseBeneficiarySummaryOnly: true']"), true);
  assert.equal(dialog.includes('checked={summaryOnly}'), true);
  assert.equal(read('components/BenefitPlanGroupBeneficiariesSearcher.js').includes('allowSummaryOnly'), true);
  assert.equal(read('components/BenefitPlanBeneficiariesSearcher.js').includes('allowSummaryOnly'), false);
});

test('the changelog does not ask the history type for current-version-only fields', () => {
  const actionsSource = fs.readFileSync(path.join(__dirname, '../src/actions.js'), 'utf8');
  assert.match(actionsSource, /formatPageQueryWithCount\('benefitPlanHistory', params, BENEFIT_PLAN_HISTORY_PROJECTION\(\)\)/);
  assert.match(actionsSource, /CURRENT_VERSION_ONLY_FIELDS = \['advancedCriteria', 'updatesRequireApproval'\]/);
});

test('task resolution dispatches the success action handled by the task reducers', () => {
  const actionsSource = fs.readFileSync(path.join(__dirname, '../src/actions.js'), 'utf8');
  const reducerSource = fs.readFileSync(path.join(__dirname, '../src/reducer.js'), 'utf8');
  assert.match(actionsSource, /`\$\{ACTION_TYPE\.RESOLVE_TASK\}_RESP`/);
  assert.match(actionsSource, /actionType: ACTION_TYPE\.RESOLVE_TASK/);
  assert.match(reducerSource, /case SUCCESS\(ACTION_TYPE\.RESOLVE_TASK\):/);
});
