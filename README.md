# openIMIS Frontend Social Protection module
This repository holds the files of the openIMIS Frontend Social Protection module.
It is dedicated to be bootstrap development of [openimis-fe_js](https://github.com/openimis/openimis-fe_js) modules, providing an empty (yet deployable) module.

Please refer to [openimis-fe_js](https://github.com/openimis/openimis-fe_js) to see how to build and deploy (in developement or server mode).

The module is built with [rollup](https://rollupjs.org/).
In development mode, you can use `npm link` and `npm start` to continuously scan for changes and automatically update your development server.

## Enrolment integration dependencies

The Social Protection enrolment criteria and nested enrolment navigation require the dedicated
Enrolment frontend integration from `nlgfc2024/openimis-fe-enrolment_js#1`. The frontend hub must
register the published component `enrolment.AdvancedCriteriaRowValue`.

A saved Program's details end with its enrolment eligibility, for a status chosen there: the fixed
and enrolment profile rules, read-only, from the Enrolment module's published component
`enrolment.ProgrammeProfileSummary` (which reads the backend `enrolmentProgrammeProfile` query), and
the Program's custom enrolment criteria for that status, which the Program form saves with the rest
of the Program. The section needs the criteria view right; editing needs the criteria update right.

Deploy this together with `nlgfc2024/openimis-fe-individual_js#22`, which removes the legacy
Individual-owned enrolment routes and translations. This module intentionally does not fall back
to the old `individual.AdvancedCriteriaRowValue` reference.

Malawi installations should override the neutral “Program” strings with “Phase” in the coremis
language pack, including the update-success/approval messages.

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)
[![Total alerts](https://img.shields.io/lgtm/alerts/g/openimis/openimis-fe-social_protection_js.svg?logo=lgtm&logoWidth=18)](https://lgtm.com/projects/g/openimis/openimis-fe-social_protection_js/alerts/)

## Main Menu Contributions

  **Benefit Plans** (benefitPlan.menu.benefitPlans key), displayed if user has the right `160001`

## Other Contributions
* `core.Router`: registering `benefitPlans`, `benefitPlan`, routes in openIMIS client-side router

## Available Contribution Points
* `benefitPlan.TabPanel.label` labels for panels under Benefit Plan detail view
* `benefitPlan.TabPanel.panel` panels under Benefit Plan detail view
* `benefitPackage.TabPanel.label` labels for panels under Benefit Package detail view
* `benefitPackage.TabPanel.panel` panels under Benefit Package detail view

## Dispatched Redux Actions
* `BENEFIT_PLAN_BENEFIT_PLANS_{REQ|RESP|ERR}` fetching BenefitPlans (as triggered by the searcher)
* `BENEFIT_PLAN_BENEFIT_PLAN_{REQ|RESP|ERR}` fetching chosen BenefitPlan
* `BENEFIT_PLAN_MUTATION_{REQ|ERR}`, sending a mutation
* `BENEFIT_PLAN_DELETE_BENEFIT_PLAN_RESP` receiving a result of delete BenefitPlan mutation
* `BENEFIT_PLAN_UPDATE_BENEFIT_PLAN_RESP` receiving a result of update BenefitPlan mutation
* `GROUP_BENEFICIARY_UPDATE_GROUP_BENEFICIARY_RESP` receiving a result of update GroupBeneficiary mutation
* `BENEFICIARY_UPDATE_BENEFICIARY_RESP` receiving a result of update Beneficiary mutation
* `BENEFIT_PLAN_CODE_FIELDS_VALIDATION_{REQ|RESP|ERR}` receiving a result of validation of BenefitPlan code
* `BENEFIT_PLAN_NAME_FIELDS_VALIDATION_{REQ|RESP|ERR}` receiving a result of validation of BenefitPlan name
* `BENEFIT_PLAN_SCHEMA_FIELDS_VALIDATION_{REQ|RESP|ERR}` receiving a result of validation of BenefitPlan schema
* `BENEFIT_PLAN_CODE_SET_VALID` setting a validity of BenefitPlan code in redux state
* `BENEFIT_PLAN_NAME_SET_VALID` setting a validity of BenefitPlan name in redux state
* `BENEFIT_PLAN_SCHEMA_SET_VALID` setting a validity of BenefitPlan schema in redux state
* `BENEFICIARY_BENEFICIARIES_{REQ|RESP|ERR}` fetching Beneficiaries (as triggered by the searcher)
* `GROUP_BENEFICIARY_GROUP_BENEFICIARIES_{REQ|RESP|ERR}` fetching GroupBeneficiaries (as triggered by the searcher)
* `BENEFICIARY_BENEFICIARY_{REQ|RESP|ERR}` fetching chosen BenefitPlan
* `GROUP_BENEFICIARY_GET_GROUP_{REQ|RESP|ERR}` fetching chosen GroupBeneficiary
* `BENEFICIARY_EXPORT_{REQ|RESP|ERR}` export list of Beneficiaries
* `GROUP_BENEFICIARY_EXPORT_{REQ|RESP|ERR}` export list of GroupBeneficiaries
* `GET_WORKFLOWS_{REQ|RESP|ERR}` fetching list of Workflows
* `GET_BENEFIT_PLAN_UPLOAD_HISTORY_{REQ|RESP|ERR}` fetching list of historical wokflow actions
* `SEARCH_BENEFIT_PLAN_TASKS_{REQ|RESP|ERR}` fetching list of tasks related to BenefitPlan

## Other Modules Listened Redux Actions
None

## Other Modules Redux State Bindings
* `state.core.user`, to access user info (rights,...)

## Configuration Options
* `maxWorkingDays`: Maximum number of working days allowed for a project. This limits both the input validation on the project form and the number of day columns rendered in the beneficiaries table. Default: `1000`
## Household beneficiary approval tasks

`GroupBeneficiaryService` is registered with the existing
`tasksManagement.tasks` contribution system. This enables the household source
in task-group selection and displays household UUID, programme and requested
status when reviewing create requests. Individual beneficiary approval previews
remain separate.

Route this source to an existing authorised beneficiary executor group. The host
automatically assigns future requests to the group; previously unassigned
RECEIVED requests also need normal task assignment before approval. ACCEPTED means
assigned for review, not approved. No approval is performed by this frontend.


### Benefit Plan user assignment access

An assignment-manager role needs all of the following rights for the complete
Users-tab workflow:

* `160007` — manage Benefit Plan user assignments and display the Users tab.
* `170001` — access the Benefit Plan tab area containing the Users tab.
* `121701` — query users through the published `admin.UserPicker` component.

Permission `160003` is the Benefit Plan update right; it is not a substitute
for assignment-management permission `160007`. These frontend checks control
visibility only. The backend remains responsible for enforcing assignment and
Benefit Plan scope permissions.

The complete workflow also requires two separate Boolean deployment settings:

* Frontend module configuration:
  `fe-social_protection.enable_benefit_plan_access_control`.
* Backend `social_protection` module configuration:
  `enable_benefit_plan_access_control`.

Both settings default to `false` and must be enabled together. Enabling only
the frontend does not bypass backend assignment or Benefit Plan scope checks;
enabling only the backend does not make the Users tab visible. The frontend
does not query the backend flag at runtime.
