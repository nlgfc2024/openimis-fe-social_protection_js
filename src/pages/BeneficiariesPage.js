import React, { useState } from 'react';
import { Box, Grid } from '@material-ui/core';
import { decodeId, Helmet, SearcherPane, useTranslations } from '@openimis/fe-core';
import { useSelector } from 'react-redux';
import BenefitPlanPicker from '../pickers/BenefitPlanPicker';
import BenefitPlanBeneficiariesSearcher from '../components/BenefitPlanBeneficiariesSearcher';
import BenefitPlanGroupBeneficiariesSearcher from '../components/BenefitPlanGroupBeneficiariesSearcher';
import {
  BENEFIT_PLAN_TYPE, MODULE_NAME, RIGHT_BENEFICIARY_SEARCH, RIGHT_BENEFIT_PLAN_SEARCH,
} from '../constants';

export default function BeneficiariesPage() {
  const [benefitPlan, setBenefitPlan] = useState(null);
  const rights = useSelector((state) => state.core?.user?.i_user?.rights);
  const { formatMessage } = useTranslations(MODULE_NAME);
  if (!rights?.includes(RIGHT_BENEFICIARY_SEARCH) || !rights.includes(RIGHT_BENEFIT_PLAN_SEARCH)) {
    return null;
  }

  const title = formatMessage('beneficiaries.pageTitle');
  const Searcher = benefitPlan?.type === BENEFIT_PLAN_TYPE.GROUP
    ? BenefitPlanGroupBeneficiariesSearcher
    : BenefitPlanBeneficiariesSearcher;
  const selectedProgramme = benefitPlan && { ...benefitPlan, id: decodeId(benefitPlan.id) };

  return (
    <Box p={2}>
      <Helmet title={title} />
      <Box mb={2}>
        <SearcherPane
          module={MODULE_NAME}
          title="beneficiaries.pageTitle"
          filterPane={(
            <Grid item xs={12} sm={6} md={4}>
              <BenefitPlanPicker
                type={BENEFIT_PLAN_TYPE.EVERY_TYPE}
                value={benefitPlan}
                onChange={setBenefitPlan}
              />
            </Grid>
          )}
        />
      </Box>
      {selectedProgramme && <Searcher key={selectedProgramme.id} benefitPlan={selectedProgramme} />}
    </Box>
  );
}
