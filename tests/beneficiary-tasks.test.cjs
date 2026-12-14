const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const babel = require('@babel/core');

const root = path.resolve(__dirname, '..');
const originalLoad = Module._load;
Module._load = function load(request, parent, isMain) {
  if (request === '@openimis/fe-core') return {
    PublishedComponent: 'section',
    decodeId: (id) => Buffer.from(id, 'base64').toString().split(':')[1],
    formatMessage: () => 'Tasks',
  };
  if (request === '@material-ui/core') return { Tab: 'button' };
  return originalLoad.call(this, request, parent, isMain);
};
const originalJS = require.extensions['.js'];
require.extensions['.js'] = function compile(module, filename) {
  if (!filename.startsWith(path.join(root, 'src') + path.sep)) return originalJS(module, filename);
  const output = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
    filename, babelrc: false, configFile: false,
    presets: [['@babel/preset-env', { targets: { node: 'current' } }], '@babel/preset-react'],
  });
  module._compile(output.code, filename);
};
const { BenefitPackageTasksTabLabel: Label, BenefitPackageTasksTabPanel: Panel } = require('../src/components/BenefitPackageTasksTab');
const {
  BENEFIT_PACKAGE_TASKS_TAB_VALUE: value, BENEFIT_PLAN_TASKS_SEARCH, BENEFIT_PLAN_TASKS_SEARCH_ALL,
} = require('../src/constants');
Module._load = originalLoad;
require.extensions['.js'] = originalJS;
const id = '12345678-1234-1234-1234-123456789abc';
const relay = Buffer.from(`BeneficiaryGQLType:${id}`).toString('base64');

test('Tasks tab is permission-gated and does not fetch while inactive or before the record loads', () => {
  assert.equal(Label({ rights: [] }), null);
  assert.equal(Panel({ value, rights: [] }), null);
  assert.equal(Panel({ value, rights: [BENEFIT_PLAN_TASKS_SEARCH] }), null);
  assert.equal(Panel({ value: 'another tab', rights: [BENEFIT_PLAN_TASKS_SEARCH], beneficiary: { id: relay } }), null);
  assert.equal(Label({ rights: [BENEFIT_PLAN_TASKS_SEARCH], tabStyle: () => '', isSelected: () => false }).props.label, 'Tasks');
});

test('individual and household enrolments use distinct record kinds and exact UUIDs', () => {
  for (const [prop, kind] of [['beneficiary', 'BENEFICIARY'], ['groupBeneficiaries', 'GROUP_BENEFICIARY']]) {
    const panel = Panel({ value, rights: [BENEFIT_PLAN_TASKS_SEARCH], [prop]: { id: relay } });
    const searcher = panel.props.children;
    assert.equal(searcher.props.relatedRecordKind, kind);
    assert.equal(searcher.props.relatedRecordId, id);
    assert.equal(searcher.props.pubRef, 'tasksManagement.taskSearcher');
  }
  const panel = Panel({ value, rights: [BENEFIT_PLAN_TASKS_SEARCH_ALL], beneficiary: { id } });
  assert.equal(panel.props.children.props.relatedRecordId, id);
});
