// A training deployment (Jobs Now, UMEP) is read from the backend's project_type, like the Training screens.
const isTrainingDeployment = (modulesManager) => (
  modulesManager.getConf('project_social_protection', 'project_type', 'WORK') === 'TRAINING'
);

export default isTrainingDeployment;
