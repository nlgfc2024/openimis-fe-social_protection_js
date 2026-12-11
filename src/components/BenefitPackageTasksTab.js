import React from 'react';
import { Tab } from '@material-ui/core';
import { decodeId, formatMessage, PublishedComponent } from '@openimis/fe-core';
import { BENEFIT_PACKAGE_TASKS_TAB_VALUE } from '../constants';

const canViewTasks = (rights = []) => rights.includes(191001) || rights.includes(191005);

export function BenefitPackageTasksTabLabel({ intl, onChange, tabStyle, isSelected, rights }) {
  if (!canViewTasks(rights)) return null;
  return (
    <Tab
      onChange={onChange}
      className={tabStyle(BENEFIT_PACKAGE_TASKS_TAB_VALUE)}
      selected={isSelected(BENEFIT_PACKAGE_TASKS_TAB_VALUE)}
      value={BENEFIT_PACKAGE_TASKS_TAB_VALUE}
      label={formatMessage(intl, 'socialProtection', 'benefitPackage.tasks.label')}
    />
  );
}

export function BenefitPackageTasksTabPanel({ value, beneficiary, groupBeneficiaries, rights }) {
  const record = beneficiary || groupBeneficiaries;
  if (!canViewTasks(rights) || !record?.id || value !== BENEFIT_PACKAGE_TASKS_TAB_VALUE) return null;
  return (
    <PublishedComponent
      pubRef="policyHolder.TabPanel"
      index={BENEFIT_PACKAGE_TASKS_TAB_VALUE}
      value={value}
    >
      <PublishedComponent
        key={`${beneficiary ? 'individual' : 'group'}:${record.id}`}
        pubRef="tasksManagement.taskSearcher"
        rights={rights}
        relatedRecordKind={beneficiary ? 'BENEFICIARY' : 'GROUP_BENEFICIARY'}
        relatedRecordId={/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(record.id) ? record.id : decodeId(record.id)}
      />
    </PublishedComponent>
  );
}
