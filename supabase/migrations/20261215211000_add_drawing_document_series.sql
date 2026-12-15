DO $migration$
DECLARE
  src text := pg_get_functiondef('public.save_company_document_draft(uuid,uuid,uuid,boolean,jsonb)'::regprocedure);
  anchor text := $s$when 'Specification' then 'SPEC'$s$;
BEGIN
  IF position($s$when 'Drawing' then 'DWG'$s$ in src) > 0 THEN RETURN; END IF;
  IF position(anchor in src) = 0 THEN RAISE EXCEPTION 'Unexpected document numbering definition'; END IF;
  EXECUTE replace(src, anchor, anchor || $s$ when 'Drawing' then 'DWG'$s$);
END
$migration$;
