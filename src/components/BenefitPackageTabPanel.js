import React from 'react';
import { Paper, Grid, Tab } from '@material-ui/core';
import { Contributions, formatMessage, useGraphqlQuery } from '@openimis/fe-core';
import { injectIntl } from 'react-intl';
import { withTheme, withStyles } from '@material-ui/core/styles';
import BusinessMonitoringPanel from './BusinessMonitoringPanel';
import useSessionState from '../util/useSessionState';
import {
  BENEFIT_PACKAGE_TABS_LABEL_CONTRIBUTION_KEY,
  BENEFIT_PACKAGE_TABS_PANEL_CONTRIBUTION_KEY,
  BENEFIT_PACKAGE_BENEFITS_TAB_VALUE,
  BENEFIT_PACKAGE_MEMBERS_TAB_VALUE,
} from '../constants';

const MONITORING_TAB = 'businessMonitoring';

const styles = (theme) => ({
  paper: theme.paper.paper,
  tableTitle: theme.table.title,
  tabs: {
    display: 'flex',
    alignItems: 'center',
  },
  selectedTab: {
    borderBottom: '4px solid white',
  },
  unselectedTab: {
    borderBottom: '4px solid transparent',
  },
  button: {
    marginLeft: 'auto',
    padding: theme.spacing(1),
    fontSize: '0.875rem',
    textTransform: 'none',
  },
});

function BenefitPackageTabPanel({
  intl, rights, classes, groupBeneficiaries, modulesManager, history, benefitPlan, beneficiary,
}) {
  const defaultTab = groupBeneficiaries ? BENEFIT_PACKAGE_MEMBERS_TAB_VALUE : BENEFIT_PACKAGE_BENEFITS_TAB_VALUE;
  const route = history?.location?.pathname ?? window.location.pathname;
  const [savedTab, setActiveTab] = useSessionState(`benefitPackage.tab:${route}`, defaultTab);

  const enrolment = groupBeneficiaries ?? beneficiary;
  const { data } = useGraphqlQuery('query BusinessMonitoringAvailable { businessMonitoringAvailable }');
  const showMonitoring = Boolean(enrolment?.uuid && data?.businessMonitoringAvailable);
  const activeTab = savedTab === MONITORING_TAB && !showMonitoring ? defaultTab : savedTab;

  const isSelected = (tab) => tab === activeTab;

  const tabStyle = (tab) => (isSelected(tab) ? classes.selectedTab : classes.unselectedTab);

  const handleChange = (_, tab) => setActiveTab(tab);

  return (
    <Paper className={classes.paper}>
      <Grid container className={`${classes.tableTitle} ${classes.tabs}`}>
        <Contributions
          contributionKey={BENEFIT_PACKAGE_TABS_LABEL_CONTRIBUTION_KEY}
          intl={intl}
          rights={rights}
          value={activeTab}
          onChange={handleChange}
          isSelected={isSelected}
          tabStyle={tabStyle}
          groupBeneficiaries={groupBeneficiaries}
          modulesManager={modulesManager}
        />
        {showMonitoring && (
          <Tab
            id="business-monitoring-tab"
            aria-controls="business-monitoring-panel"
            onChange={handleChange}
            className={tabStyle(MONITORING_TAB)}
            selected={isSelected(MONITORING_TAB)}
            value={MONITORING_TAB}
            label={formatMessage(intl, 'socialProtection', 'businessMonitoring.tab')}
          />
        )}
      </Grid>
      <Contributions
        contributionKey={BENEFIT_PACKAGE_TABS_PANEL_CONTRIBUTION_KEY}
        rights={rights}
        value={activeTab}
        groupBeneficiaries={groupBeneficiaries}
        modulesManager={modulesManager}
        history={history}
        benefitPlan={benefitPlan}
        beneficiary={beneficiary}
      />
      {showMonitoring && isSelected(MONITORING_TAB) && (
        <div id="business-monitoring-panel" role="tabpanel" aria-labelledby="business-monitoring-tab">
          <BusinessMonitoringPanel
            key={enrolment.uuid}
            intl={intl}
            enrolmentId={enrolment.uuid}
            enrolmentType={groupBeneficiaries ? 'GROUP' : 'INDIVIDUAL'}
          />
        </div>
      )}
    </Paper>
  );
}

export default injectIntl(withTheme(withStyles(styles)(BenefitPackageTabPanel)));
