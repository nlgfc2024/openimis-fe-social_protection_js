const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const { transformFileSync } = require('@babel/core');

// Exercise the custom renderInput: it bypasses core Autocomplete's input renderer.
function renderInput(props = {}, sharedHint = 'Deployment hint') {
  const { code } = transformFileSync(path.join(__dirname, '../src/pickers/BenefitPlanPicker.js'), {
    babelrc: false, configFile: false,
    presets: [['@babel/preset-env', { targets: { node: 'current' } }], '@babel/preset-react'],
  });
  const createElement = (type, props, ...children) => ({ type, props: { ...props, children } });
  const mocks = {
    react: { createElement, useState: (value) => [value, () => {}] },
    '@material-ui/core': { TextField: 'TextField', Tooltip: 'Tooltip' },
    '@openimis/fe-core': {
      Autocomplete: 'Autocomplete',
      useModulesManager: () => ({}),
      useGraphqlQuery: () => ({ data: null }),
      useTranslations: (namespace) => ({
        formatMessage: (key) => namespace === 'core.Autocomplete' && key === 'placeholder'
          ? sharedHint : key,
        formatMessageWithValues: (key) => key,
      }),
    },
    '../constants': { BENEFIT_PLANS_QUANTITY_LIMIT: 10, BENEFIT_PLAN_TYPE: { INDIVIDUAL: 'INDIVIDUAL' } },
  };
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports,
    (name) => Object.hasOwn(mocks, name) ? mocks[name] : require(name));
  const picker = module.exports.default(props);
  return picker.props.renderInput({ id: 'program' }).props.children[0].props;
}

test('Program input inherits the core language-pack hint and keeps its label', () => {
  assert.equal(renderInput().placeholder, 'Deployment hint');
  assert.equal(renderInput({}, 'Search or select...').placeholder, 'Search or select...');
  assert.equal(renderInput().label, 'BenefitPlanPicker.label');
  assert.equal(renderInput().id, 'program');
});

test('Program input respects custom, hidden and read-only placeholders', () => {
  assert.equal(renderInput({ placeholder: 'Custom' }).placeholder, 'Custom');
  assert.equal(renderInput({ withPlaceholder: false, placeholder: 'Custom' }).placeholder, undefined);
  assert.equal(renderInput({ readOnly: true }).placeholder, undefined);
});
