-- Extend the fixed official index allowlist; retain existing rows and privileges.
alter table public.aviation_regulatory_scan_state
  drop constraint aviation_regulatory_scan_state_source_id_check,
  add constraint aviation_regulatory_scan_state_source_id_check
  check (source_id in ('easa-decisions', 'easa-npa', 'easa-ear', 'ukcaa-skywise', 'ukcaa-ors9', 'faa-register', 'tcca-alerts', 'casa-consultations', 'caas-airworthiness', 'icao-announcements', 'uk-maa-index'));
