create table public.paid_publication_files (
  publication_code text primary key,
  pdf_bytes bytea not null,
  byte_length integer generated always as (octet_length(pdf_bytes)) stored,
  constraint paid_publication_files_valid_pdf check (
    octet_length(pdf_bytes) between 5 and 4000000
    and substring(pdf_bytes from 1 for 5) = decode('255044462d', 'hex')
  )
);

alter table public.paid_publication_files enable row level security;

revoke all on table public.paid_publication_files from public, anon, authenticated, service_role;
grant select on table public.paid_publication_files to service_role;
