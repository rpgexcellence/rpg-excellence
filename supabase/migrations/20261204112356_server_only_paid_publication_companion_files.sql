create table public.paid_publication_companion_files (
  publication_code text not null references public.paid_publication_files(publication_code),
  file_kind text not null check (file_kind in ('toolkit', 'posters')),
  file_bytes bytea not null,
  byte_length integer generated always as (octet_length(file_bytes)) stored,
  sha256 text generated always as (encode(sha256(file_bytes), 'hex')) stored,
  primary key (publication_code, file_kind),
  check (
    octet_length(file_bytes) between 5 and 4000000
    and (
      (file_kind = 'toolkit' and substring(file_bytes from 1 for 4) = decode('504b0304', 'hex'))
      or (file_kind = 'posters' and substring(file_bytes from 1 for 5) = decode('255044462d', 'hex'))
    )
  )
);

alter table public.paid_publication_companion_files enable row level security;
revoke all on table public.paid_publication_companion_files from public, anon, authenticated, service_role;
grant select on table public.paid_publication_companion_files to service_role;
