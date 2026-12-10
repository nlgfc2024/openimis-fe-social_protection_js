import React, { useState } from 'react';
import {
  Box, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton,
  FormControlLabel, InputAdornment, MenuItem, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography,
} from '@material-ui/core';
import VisibilityIcon from '@material-ui/icons/Visibility';
import EditIcon from '@material-ui/icons/Edit';
import DeleteIcon from '@material-ui/icons/DeleteOutline';
import { formatMessage, graphqlWithVariables, useGraphqlQuery } from '@openimis/fe-core';
import { useDispatch } from 'react-redux';
import useSessionState from '../util/useSessionState';

const PAGE_SIZE = 20;
const LIST_QUERY = `
  query BusinessMonitoring($id: UUID!, $type: MonitoringEnrolmentType!, $offset: Int!, $limit: Int!) {
    businessMonitoringForm(enrolmentId: $id, enrolmentType: $type) {
      programmeCode version fields canSubmit
    }
    businessMonitoringRecords(enrolmentId: $id, enrolmentType: $type, offset: $offset, limit: $limit) {
      id periodStart dateSubmitted submitter answers form canEdit canDelete
    }
  }
`;
const SUBMIT_MUTATION = `
  mutation SubmitBusinessMonitoring(
    $id: UUID!, $type: MonitoringEnrolmentType!, $submission: UUID!,
    $start: Date!, $version: String!, $answers: GenericScalar!
  ) {
    submitBusinessMonitoringRecord(
      enrolmentId: $id, enrolmentType: $type, submissionId: $submission,
      periodStart: $start, formVersion: $version, answers: $answers
    ) { id errors }
  }
`;

const UPDATE_MUTATION = `
  mutation UpdateBusinessMonitoring(
    $id: UUID!, $type: MonitoringEnrolmentType!, $record: UUID!, $start: Date!, $answers: GenericScalar!
  ) {
    updateBusinessMonitoringRecord(
      enrolmentId: $id, enrolmentType: $type, recordId: $record, periodStart: $start, answers: $answers
    ) { id errors }
  }
`;
const DELETE_MUTATION = `
  mutation DeleteBusinessMonitoring($id: UUID!, $type: MonitoringEnrolmentType!, $record: UUID!) {
    deleteBusinessMonitoringRecord(enrolmentId: $id, enrolmentType: $type, recordId: $record) { id }
  }
`;

function visibleFields(fields, answers) {
  const visibleKeys = new Set();
  return fields.filter((field) => {
    const condition = field.visible_if;
    const visible = !condition || (
      visibleKeys.has(condition.field) && answers[condition.field] === condition.equals
    );
    if (visible) visibleKeys.add(field.key);
    return visible;
  });
}

function groupAmount(value) {
  // Keep the original decimal digits, including amounts larger than JavaScript's safe integer range.
  return String(value).replace(/^([+-]?)([0-9]+)(\.[0-9]*)?$/, (_, sign, whole, fraction = '') => (
    `${sign}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${fraction}`
  ));
}

function FieldInput({ field, value, onChange, error, message }) {
  const { choices, key, required, type, unit, label } = field;
  const [focused, setFocused] = useState(false);
  const numeric = type === 'integer' || type === 'decimal';
  const money = numeric && unit === 'MK';
  const workerCount = ['paid_workers', 'unpaid_workers'].includes(key);
  const caption = workerCount ? `${label}${message('excludeOwners')}` : label;
  const fieldLabel = unit && !money ? `${caption} (${unit})` : caption;
  if (type === 'multichoice') {
    return (
      <Box role="group" aria-label={fieldLabel}>
        <Typography>{fieldLabel}{required && ' *'}</Typography>
        {choices.map((choice) => (
          <FormControlLabel
            key={choice}
            label={choice}
            control={(
              <Checkbox
                checked={(value ?? []).includes(choice)}
                onChange={({ target }) => onChange(
                  key,
                  target.checked ? [...(value ?? []), choice] : value.filter((item) => item !== choice),
                )}
              />
            )}
          />
        ))}
        {error && <Typography color="error" variant="caption">{error}</Typography>}
      </Box>
    );
  }

  const select = type === 'choice' || type === 'boolean';
  const placeholder = message(select ? 'selectPlaceholder' : numeric ? 'numberPlaceholder' : 'textPlaceholder');
  let inputValue = value ?? '';
  if (money && !focused) inputValue = groupAmount(inputValue);
  if (type === 'boolean' && typeof value === 'boolean') inputValue = String(value);
  return (
    <TextField
      fullWidth
      size="small"
      label={fieldLabel}
      required={required}
      select={select}
      placeholder={select ? undefined : placeholder}
      InputLabelProps={{ shrink: true }}
      SelectProps={select ? {
        displayEmpty: true,
        renderValue: (selected) => {
          if (selected === '') return <Typography component="span" color="textSecondary">{placeholder}</Typography>;
          return type === 'boolean' ? message(selected === 'true' ? 'yes' : 'no') : selected;
        },
      } : undefined}
      value={inputValue}
      type="text"
      InputProps={money ? {
        startAdornment: (
          <InputAdornment
            position="start"
            disableTypography
            disablePointerEvents
            style={{ height: 'auto', maxHeight: 'none', marginTop: 0, transform: 'translateY(-2px)' }}
          >
            MK
          </InputAdornment>
        ),
      } : undefined}
      inputProps={numeric ? { inputMode: type === 'integer' ? 'numeric' : 'decimal' } : undefined}
      onFocus={money ? () => setFocused(true) : undefined}
      onBlur={money ? () => setFocused(false) : undefined}
      error={Boolean(error)}
      helperText={error}
      onChange={({ target }) => {
        const next = money ? target.value.replace(/,/g, '').trim() : target.value;
        if (numeric) {
          const digits = type === 'integer' ? /^-?\d*$/ : /^-?\d*(?:\.\d*)?$/;
          if (!digits.test(next) || (field.min >= 0 && next.startsWith('-'))) return;
        }
        onChange(key, type === 'boolean' && next !== '' ? next === 'true' : next);
      }}
    >
      {select && <MenuItem value="">{message('unanswered')}</MenuItem>}
      {type === 'boolean' && <MenuItem value="true">{message('yes')}</MenuItem>}
      {type === 'boolean' && <MenuItem value="false">{message('no')}</MenuItem>}
      {type === 'choice' && choices.map((choice) => <MenuItem key={choice} value={choice}>{choice}</MenuItem>)}
    </TextField>
  );
}

function formatAnswer(answer, message, field) {
  if (field.unit === 'MK' && ['integer', 'decimal'].includes(field.type) && answer != null && answer !== '') {
    return `MK ${groupAmount(answer)}`;
  }
  if (typeof answer === 'boolean') return message(answer ? 'yes' : 'no');
  if (Array.isArray(answer)) return answer.join(', ');
  return answer ?? '—';
}

export default function BusinessMonitoringPanel({ intl, enrolmentId, enrolmentType }) {
  const dispatch = useDispatch();
  const [page, setPage] = useSessionState(`businessMonitoring.page:${enrolmentType}:${enrolmentId}`, 0);
  const [draft, setDraft] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [requestFailed, setRequestFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const message = (key) => formatMessage(intl, 'socialProtection', `businessMonitoring.${key}`);
  const variables = { id: enrolmentId, type: enrolmentType };
  const { data, isLoading, error, refetch } = useGraphqlQuery(
    LIST_QUERY,
    { ...variables, offset: page * PAGE_SIZE, limit: PAGE_SIZE + 1 },
  );
  const form = data?.businessMonitoringForm;
  const records = data?.businessMonitoringRecords ?? [];
  const fields = draft ? visibleFields(draft.fields, draft.answers) : [];
  const openForm = (record) => {
    setFieldErrors({});
    setRequestFailed(false);
    setDraft({
      record: record?.id,
      version: record ? record.form.version : form.version,
      fields: record ? record.form.fields : form.fields,
      submission: record ? undefined : window.crypto.randomUUID(),
      start: record?.periodStart ?? '',
      answers: record?.answers ?? {},
    });
  };

  const changeAnswer = (key, value) => {
    setFieldErrors((previous) => ({ ...previous, [key]: undefined }));
    setDraft((previous) => ({ ...previous, answers: { ...previous.answers, [key]: value } }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving || !draft) return;
    const answers = {};
    fields.forEach(({ key, difference, sum }) => {
      const value = draft.answers[key];
      if (difference || sum || value === undefined || value === '' || (Array.isArray(value) && !value.length)) return;
      answers[key] = value;
    });
    setSaving(true);
    setFieldErrors({});
    setRequestFailed(false);
    try {
      const query = draft.record ? UPDATE_MUTATION : SUBMIT_MUTATION;
      const input = draft.record ? { record: draft.record } : { submission: draft.submission, version: draft.version };
      const action = await dispatch(graphqlWithVariables(query, {
        ...variables, ...input, start: draft.start, answers,
      }));
      const result = draft.record
        ? action.payload?.data?.updateBusinessMonitoringRecord
        : action.payload?.data?.submitBusinessMonitoringRecord;
      if (action.error || !result) throw new Error('Business Monitoring submission failed');
      if (result.errors) setFieldErrors(result.errors);
      else if (result.id) {
        setDraft(null);
        if (page === 0) refetch();
        else setPage(0);
      } else setRequestFailed(true);
    } catch {
      setRequestFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async () => {
    if (!deleting || saving) return;
    setSaving(true);
    setRequestFailed(false);
    try {
      const action = await dispatch(graphqlWithVariables(DELETE_MUTATION, { ...variables, record: deleting.id }));
      if (action.error || !action.payload?.data?.deleteBusinessMonitoringRecord?.id) {
        throw new Error('Business Monitoring deletion failed');
      }
      setDeleting(null);
      if (page > 0 && records.length === 1) setPage(page - 1);
      else refetch();
    } catch {
      setRequestFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const errorFor = (key) => fieldErrors[key]?.join(' ');
  const formError = errorFor('form_version');
  return (
    <Box p={3}>
      {isLoading && <CircularProgress size={24} aria-label={message('loading')} />}
      {error && <Typography role="alert" color="error">{message('loadError')}</Typography>}
      {!isLoading && !error && !form && <Typography role="status">{message('noForm')}</Typography>}
      {form?.canSubmit && (
        <Box mb={2} display="flex" justifyContent="flex-end">
          <Button variant="contained" color="primary" onClick={() => openForm()}>{message('add')}</Button>
        </Box>
      )}
      {!isLoading && !error && records.length === 0 && <Typography>{message('noRecords')}</Typography>}
      {records.length > 0 && (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{message('periodStart')}</TableCell>
              <TableCell>{message('submitter')}</TableCell>
              <TableCell>{message('submitted')}</TableCell>
              <TableCell>{message('actions')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {records.slice(0, PAGE_SIZE).map((record) => (
              <TableRow key={record.id}>
                <TableCell>{intl.formatDate(record.periodStart, { timeZone: 'UTC' })}</TableCell>
                <TableCell>{record.submitter}</TableCell>
                <TableCell>{intl.formatDate(record.dateSubmitted)}</TableCell>
                <TableCell>
                  <Box display="flex" alignItems="center" style={{ gap: 8 }}>
                    <Tooltip title={message('view')}>
                      <IconButton size="small" aria-label={message('details')} onClick={() => setSelected(record)}>
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {record.canEdit && (
                      <Tooltip title={message('edit')}>
                        <IconButton size="small" aria-label={message('edit')} onClick={() => openForm(record)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {record.canDelete && (
                      <Tooltip title={message('delete')}>
                        <IconButton size="small" aria-label={message('delete')} onClick={() => {
                          setRequestFailed(false);
                          setDeleting(record);
                        }}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {!isLoading && (page > 0 || records.length > PAGE_SIZE) && (
        <Box display="flex" justifyContent="flex-end">
          <Button disabled={page === 0} onClick={() => setPage(page - 1)}>{message('previous')}</Button>
          <Button disabled={records.length <= PAGE_SIZE} onClick={() => setPage(page + 1)}>{message('next')}</Button>
        </Box>
      )}
      {draft && (
        <Dialog
          open
          fullWidth
          maxWidth="lg"
          PaperProps={{ square: true }}
          aria-labelledby="monitoring-record-title"
          onClose={() => !saving && setDraft(null)}
        >
          <form onSubmit={submit}>
            <DialogTitle id="monitoring-record-title">{message(draft.record ? 'edit' : 'add')}</DialogTitle>
            <DialogContent dividers>
              {requestFailed && <Typography role="alert" color="error">{message('saveError')}</Typography>}
              {(formError || errorFor('answers')) && <Typography role="alert" color="error">{formError || errorFor('answers')}</Typography>}
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField
                    fullWidth
                    required
                    size="small"
                    label={message('periodStart')}
                    value={draft.start}
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    onChange={({ target }) => setDraft((previous) => ({ ...previous, start: target.value }))}
                  />
                </Grid>
                {fields.map((field) => (
                  <Grid item xs={12} sm={6} md={4} key={field.key}>
                    {(field.difference || field.sum) ? (
                      <>
                        <Typography>{field.label}</Typography>
                        <Typography variant="caption">{errorFor(field.key) || message('calculated')}</Typography>
                      </>
                    ) : (
                      <FieldInput
                        field={field}
                        value={draft.answers[field.key]}
                        onChange={changeAnswer}
                        error={errorFor(field.key)}
                        message={message}
                      />
                    )}
                  </Grid>
                ))}
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button disabled={saving} onClick={() => setDraft(null)}>{message('cancel')}</Button>
              {formError ? (
                <Button onClick={() => { setDraft(null); refetch(); }}>{message('reload')}</Button>
              ) : (
                <Button color="primary" variant="contained" type="submit" disabled={saving}>{message('save')}</Button>
              )}
            </DialogActions>
          </form>
        </Dialog>
      )}
      {deleting && (
        <Dialog open onClose={() => !saving && setDeleting(null)} aria-labelledby="monitoring-delete-title">
          <DialogTitle id="monitoring-delete-title">{message('delete')}</DialogTitle>
          <DialogContent>
            <Typography>{message('confirmDelete')}</Typography>
            {requestFailed && <Typography role="alert" color="error">{message('deleteError')}</Typography>}
          </DialogContent>
          <DialogActions>
            <Button disabled={saving} onClick={() => setDeleting(null)}>{message('cancel')}</Button>
            <Button color="secondary" disabled={saving} onClick={deleteRecord}>{message('delete')}</Button>
          </DialogActions>
        </Dialog>
      )}
      {selected && (
        <Dialog
          open
          fullWidth
          maxWidth="lg"
          PaperProps={{ square: true }}
          aria-labelledby="monitoring-details-title"
          onClose={() => setSelected(null)}
        >
          <DialogTitle id="monitoring-details-title">{message('details')}</DialogTitle>
          <DialogContent dividers>
            <Grid component="dl" container spacing={3}>
              {visibleFields(selected.form.fields, selected.answers).map((field) => (
                <Grid component="div" item xs={12} sm={6} md={4} key={field.key}>
                  <Typography component="dt" variant="body2" color="textSecondary">
                    {field.unit && field.unit !== 'MK' ? `${field.label} (${field.unit})` : field.label}
                  </Typography>
                  <Box component="dd" m={0} mt={0.5} fontWeight={500} style={{ overflowWrap: 'anywhere' }}>
                    {formatAnswer(selected.answers[field.key], message, field)}
                  </Box>
                </Grid>
              ))}
            </Grid>
          </DialogContent>
          <DialogActions><Button onClick={() => setSelected(null)}>{message('close')}</Button></DialogActions>
        </Dialog>
      )}
    </Box>
  );
}
