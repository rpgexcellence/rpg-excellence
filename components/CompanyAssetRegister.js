"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useId, useState } from "react";
import { ASSET_CATEGORIES, CATEGORY_BY_ID, assetCategories, CALIBRATION_RESULTS } from "../lib/asset-catalog";
import { useDeviceDraftState } from "./DeviceDraftWorkspace";
import { DocumentRecordActiveTabField, DocumentRecordEditLink, DocumentRecordPanel, DocumentRecordTabs, useDocumentRecordValidation } from "./DocumentRecordTabs";
import editStyles from "../app/portal/asset-management/asset-management.module.css";
import { recordAssetMaintenance, saveCompanyAsset } from "../app/portal/company/assets/actions";
const initialState = {
  error: "",
  success: ""
};
const personLabel = person => [person.first_name, person.last_name].filter(Boolean).join(" ") || person.email;
function Message({
  state
}) {
  return <>{state?.error && <p className="carMessage error" role="alert">{state.error}</p>}{state?.success && <p className="carMessage success" role="status">{state.success}</p>}</>;
}
function DocumentPicker({
  documents = [],
  initialIds = [],
  draftEnabled = false
}) {
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useDeviceDraftState("asset.new.documentIds", initialIds, draftEnabled);
  const searchId = useId();
  const ids = Array.isArray(selectedIds) ? [...new Set(selectedIds.filter(id => typeof id === "string"))] : [];
  const selected = new Set(ids);
  const byId = new Map(documents.map(document => [document.id, document]));
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const results = documents.filter(document => {
    const text = [document.document_number, document.title, document.document_type, document.standard, document.revision, document.description].filter(Boolean).join(" ").toLocaleLowerCase();
    return terms.every(term => text.includes(term));
  });
  const toggle = (id, checked) => setSelectedIds(current => {
    const existing = Array.isArray(current) ? current : [];
    return checked ? [...new Set([...existing, id])] : existing.filter(value => value !== id);
  });
  return <div className="carDocumentPicker">
    {ids.map(id => <input key={id} type="hidden" name="controlled_document_ids" value={id} />)}
    <details className="carRegisterPicker">
      <summary><span>Select documents from the register</span><span className="carDocumentCount">{ids.length} selected</span><span aria-hidden="true" className="carPickerChevron">⌄</span></summary>
      <div className="carRegisterBody">
        <label htmlFor={searchId}>Search the document register</label>
        <div className="carRegisterSearch"><input id={searchId} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search document number, title, standard or type…" autoComplete="off" /><button type="button" onClick={() => setQuery("")} disabled={!query}>Clear search</button></div>
        <p className="carRegisterResults" role="status">{results.length} of {documents.length} current documents shown · Tick every document that applies.</p>
        <div className="carRegisterOptions" role="group" aria-label="Current register documents">
          {results.length ? results.map(document => <label className={"carRegisterOption".concat(selected.has(document.id) ? " selected" : "", "")} key={document.id}>
            <input type="checkbox" checked={selected.has(document.id)} onChange={event => toggle(document.id, event.target.checked)} />
            <span><strong>{document.document_number || "Document"}</strong><span>{document.title || "Untitled document"}</span><small>{[document.standard, document.document_type, "Revision ".concat(document.revision || "current", ""), document.status || "Current"].filter(Boolean).join(" · ")}</small></span>
          </label>) : <p className="carRegisterEmpty">{documents.length ? "No matching documents. Try another number, title or standard, or clear the search." : "No current documents are available in the document register."}</p>}
        </div>
      </div>
    </details>
    <div className="carSelectedDocs" aria-label="Selected document links">
      <div className="carSelectedHeader"><strong role="status">{ids.length} {ids.length === 1 ? "document" : "documents"} selected</strong>{ids.length > 0 && <button type="button" onClick={() => setSelectedIds([])}>Clear selection</button>}</div>
      {ids.length ? ids.map(id => {
        const document = byId.get(id);
        return <div key={id} className={!document ? "carDocumentUnavailable" : ""}><span><strong>{document?.document_number || "Previously selected document"}</strong> {document?.title || "Unavailable in the current register"}<small>{document ? "Revision ".concat(document.revision || "current", " \xB7 ").concat(document.document_type || "Controlled document", "") : "Remove this selection or check its current status in the document register before saving."}</small></span><button type="button" onClick={() => toggle(id, false)} aria-label={"Remove ".concat(document?.title || "unavailable document", "")}>Remove</button></div>;
      }) : <p>No documents selected. Open the register picker above to choose one or more.</p>}
    </div>
    <small>Selections remain ticked when you search or close this picker. Links are saved with the asset.</small>
  </div>;
}
function AssetCategoryPicker({
  value,
  onChange
}) {
  const [search, setSearch] = useState("");
  const selected = new Set(value);
  const matches = ASSET_CATEGORIES.filter(([id, label]) => [id, label].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  return <div className="carDocumentPicker carCategoryPicker">{value.map(id => <input key={id} type="hidden" name="asset_categories" value={id} />)}<input type="hidden" name="asset_type" value={CATEGORY_BY_ID.get(value[0])?.primary || ""} /><details className="carRegisterPicker"><summary><span>Choose asset types / categories *</span><span className="carDocumentCount">{value.length} selected</span><span aria-hidden="true" className="carPickerChevron">⌄</span></summary><div className="carRegisterBody"><label>Search asset categories<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="e.g. lifting, NDT, pressure, metrology" style={{
            display: "block",
            width: "100%",
            marginTop: 7
          }} /></label><div className="carRegisterOptions carCategoryOptions" role="group" aria-label="Asset categories">{matches.map(([id, label]) => <label key={id} className={"carRegisterOption".concat(selected.has(id) ? " selected" : "", "")}><input type="checkbox" checked={selected.has(id)} onChange={e => onChange(current => e.target.checked ? [...new Set([...current, id])] : current.filter(x => x !== id))} /><span><strong>{label}</strong></span></label>)}</div>{!matches.length && <p>No matching categories.</p>}</div></details><small>{value.map(id => CATEGORY_BY_ID.get(id)?.label).filter(Boolean).join(" · ") || "Select at least one category."} The first selected category sets the primary reporting group. Categories do not determine statutory requirements.</small></div>;
}
export default function CompanyAssetRegister({
  organizationId,
  locations = [],
  people = [],
  suppliers = [],
  documents = [],
  asset = null,
  linkedDocumentIds = [],
  draftEnabled = false,
  recordEditor = null,
  saveAction = saveCompanyAsset
}) {
  const [state, action, pending] = useActionState(saveAction, initialState);
  const [ppmRequired, setPpmRequired] = useDeviceDraftState("asset.new.ppmRequired", Boolean(asset?.ppm_required), draftEnabled && !asset?.id);
  const [ownerType, setOwnerType] = useDeviceDraftState("asset.new.maintenanceOwnerType", asset?.maintenance_owner_type || "internal", draftEnabled && !asset?.id);
  const editing = Boolean(asset?.id);
  const [categories, setCategories] = useDeviceDraftState("asset.new.categories", assetCategories(asset || {
    asset_type: "equipment"
  }), draftEnabled && !editing);
  const [calRequired, setCalRequired] = useDeviceDraftState("asset.new.calibrationRequired", Boolean(asset?.calibration_required), draftEnabled && !editing);
  const [serviceHistory, setServiceHistory] = useDeviceDraftState("asset.new.serviceHistory", false, draftEnabled && !editing);
  const [calHistory, setCalHistory] = useDeviceDraftState("asset.new.calibrationHistory", false, draftEnabled && !editing);
  const [requestId, setRequestId] = useDeviceDraftState("asset.new.requestId", "", draftEnabled && !editing);
  useEffect(() => {
    if (!requestId) setRequestId(crypto.randomUUID());
  }, [requestId, setRequestId]);
  useEffect(() => {
    if (editing && state?.success) {
      setRequestId(crypto.randomUUID());
      setServiceHistory(false);
      setCalHistory(false);
    }
  }, [state, editing]);
  const hiddenFields = <>
    <input type="hidden" name="organization_id" value={organizationId} />
    <input type="hidden" name="asset_request_id" value={requestId} />
    {editing && <input type="hidden" name="id" value={asset.id} />}
  </>;
  const lifecycleFields = <div className="carField"><label>Criticality *</label><select name="criticality" defaultValue={asset?.criticality || "medium"}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select><small>Rate the consequence of the asset being unavailable or unsafe.</small></div>;
  const statusField = <div className="carField"><label>Operational status *</label><select name="operational_status" defaultValue={asset?.operational_status || "active"}><option value="active">Active</option><option value="out_of_service">Out of service</option><option value="retired">Retired</option></select></div>;
  const identityFields = <div className="carGrid">
        <div className="carField"><label>Asset reference</label><input name="asset_reference" defaultValue={asset?.asset_reference || ""} readOnly={editing} placeholder="Generated automatically" /><small>{editing ? "Controlled reference cannot be removed." : "Leave blank to generate AST-YEAR-XXXXXX."}</small></div>
        <div className="carField"><label>Asset name *</label><input name="asset_name" required maxLength={180} defaultValue={asset?.asset_name || ""} placeholder="e.g. Welding bay extraction unit" /></div>
        <div className="carField full carCategoryField"><AssetCategoryPicker value={categories} onChange={setCategories} /></div>
        {!recordEditor && lifecycleFields}
        {!recordEditor && statusField}
        <div className="carField"><label>Company location *</label><select name="site_location_id" defaultValue={asset?.site_location_id || ""} required><option value="" disabled>{locations.length ? "Select controlled Site Profile" : "No active Site Profiles available"}</option>{locations.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}</select><small>From <Link href="/portal/company/sites">Administration → Site Profile</Link>.</small></div>
        <div className="carField"><label>Accountable asset owner *</label><select name="asset_owner_person_id" defaultValue={asset?.asset_owner_person_id || ""} required><option value="" disabled>{people.length ? "Select active Company User" : "No active Company Users available"}</option>{people.map(person => <option value={person.id} key={person.id}>{personLabel(person)}{person.position ? " \u2014 ".concat(person.position, "") : ""}</option>)}</select><small>Ownership is controlled through People, Roles &amp; Access.</small></div>
        <div className="carField"><label>Area / department</label><input name="area_department" maxLength={180} defaultValue={asset?.area_department || ""} placeholder="e.g. Engineering Hall / Bay 4" /></div>
        <div className="carField"><label>Manufacturer</label><input name="manufacturer" defaultValue={asset?.manufacturer || ""} /></div>
        <div className="carField"><label>Model</label><input name="model" defaultValue={asset?.model || ""} /></div>
        <div className="carField"><label>Serial number</label><input name="serial_number" defaultValue={asset?.serial_number || ""} /></div>
        <div className="carField"><label>Maintenance delivery *</label><select name="maintenance_owner_type" value={ownerType} onChange={event => setOwnerType(event.target.value)}><option value="internal">Internal Facilities / Operations</option><option value="supplier">Approved supplier</option></select><small>Select who performs the work. Internal accountability remains with a named Company User.</small></div>
        <div className="carField"><label>Internal maintenance owner *</label><select name="maintenance_owner_person_id" defaultValue={asset?.maintenance_owner_person_id || asset?.asset_owner_person_id || ""} required><option value="" disabled>Select Company User</option>{people.map(person => <option value={person.id} key={person.id}>{personLabel(person)}{person.position ? " - ".concat(person.position, "") : ""}</option>)}</select><small>Facilities or Operations owner responsible for planning, access and evidence.</small></div>
        {ownerType === "supplier" && <div className="carField"><label>Approved maintenance supplier *</label><select name="maintenance_supplier_id" defaultValue={asset?.maintenance_supplier_id || ""} required><option value="" disabled>{suppliers.length ? "Select approved supplier" : "No approved suppliers available"}</option>{suppliers.map(supplier => <option value={supplier.id} key={supplier.id}>{supplier.legal_name || supplier.name}</option>)}</select><small>Linked to the Supplier Management register.</small></div>}
        <div className="carField full"><label>Description and identification guidance</label><textarea name="description" maxLength={2000} defaultValue={asset?.description || ""} placeholder="Record the asset boundary, function and information needed to identify the correct equipment." /></div>
      </div>;
  const documentFields = <fieldset className="carPpm"><legend>Linked documented information</legend><p>Link the current work instructions, operating manuals, safe systems of work, inspection standards or other controlled documents needed to operate and maintain this asset.</p><DocumentPicker documents={documents} initialIds={linkedDocumentIds} draftEnabled={draftEnabled && !editing} /><Link className="carModuleLink" href="/portal/documents">Open document register</Link></fieldset>;
  const ppmFields = <>      <fieldset className="carPpm"><legend>Planned preventive maintenance (PPM)</legend><label className="carSwitch"><input type="checkbox" checked={ppmRequired} onChange={event => setPpmRequired(event.target.checked)} /><span>PPM or periodic inspection is required</span></label><input type="hidden" name="ppm_required" value={ppmRequired ? "true" : "false"} />{ppmRequired && <div className="carGrid ppm"><div className="carField"><label>Frequency number *</label><input type="number" min="1" name="ppm_frequency_value" required defaultValue={asset?.ppm_frequency_value || 1} /></div><div className="carField"><label>Frequency unit *</label><select name="ppm_frequency_unit" required defaultValue={asset?.ppm_frequency_unit || "months"}><option value="days">Days</option><option value="weeks">Weeks</option><option value="months">Months</option><option value="years">Years</option></select></div><div className="carField"><label>Last maintenance date</label><input type="date" name="last_maintenance_date" defaultValue={asset?.last_maintenance_date || ""} /></div><div className="carField"><label>Next maintenance due</label><input type="date" name="next_maintenance_date" defaultValue={asset?.next_maintenance_date || ""} /><small>Calculated from the last completed date and frequency; otherwise enter an explicit next due date.</small></div><div className="carField full"><label>Maintenance requirements / notes</label><textarea name="maintenance_notes" defaultValue={asset?.maintenance_notes || ""} placeholder="Define servicing, inspection, calibration or statutory examination requirements." /></div></div>}</fieldset>
      <fieldset className="carPpm"><legend>Existing service / inspection record</legend>
       <label className="carSwitch"><input type="checkbox" checked={serviceHistory} onChange={e => setServiceHistory(e.target.checked)} /><span>Add completed service / PPM evidence to asset history</span></label><input type="hidden" name="initial_service_required" value={serviceHistory ? "true" : "false"} />
       {serviceHistory && <div className="carGrid ppm"><div className="carField"><label>Last completed service / inspection date *</label><input type="date" name="initial_service_date" required /></div><div className="carField"><label>Type of completed work *</label><select name="initial_service_type" defaultValue="planned"><option value="planned">Planned servicing / PPM</option><option value="inspection">Inspection</option><option value="statutory">Statutory examination</option><option value="repair">Repair</option><option value="breakdown">Breakdown repair</option><option value="other">Other</option></select></div><div className="carField"><label>Service provider / person</label><input name="initial_service_provider" maxLength={180} /><small>Record the actual performer/provider if known; internal accountability remains with the selected maintenance owner.</small></div><div className="carField"><label>Report / work order reference</label><input name="initial_service_reference" maxLength={500} /></div><div className="carField full"><label>Completed work / findings</label><textarea name="initial_service_notes" maxLength={2000} /></div><div className="carField full"><label>Service / inspection report</label><input type="file" name="initial_service_file" accept=".pdf,.png,.jpg,.jpeg,.txt,.csv,.doc,.docx,.xls,.xlsx" /><small>Optional · maximum 2 MB. Files must be selected again after draft recovery.</small></div></div>}
      </fieldset>
</>;
  const calibrationFields = <fieldset className="carPpm"><legend>Calibration controls</legend><label className="carSwitch"><input type="checkbox" checked={calRequired} onChange={e => setCalRequired(e.target.checked)} /><span>Calibration is required</span></label><input type="hidden" name="calibration_required" value={calRequired ? "true" : "false"} />
       <p>Calibration is separate from servicing and safety inspection. A due date or uploaded certificate does not by itself establish suitability for use.</p>
       {calRequired && <><div className="carGrid ppm"><div className="carField"><label>Calibration interval number</label><input name="calibration_frequency_value" type="number" min="1" max="1000" defaultValue={asset?.calibration_frequency_value || ""} /></div><div className="carField"><label>Calibration interval unit</label><select name="calibration_frequency_unit" defaultValue={asset?.calibration_frequency_unit || "months"}><option value="days">Days</option><option value="weeks">Weeks</option><option value="months">Months</option><option value="years">Years</option></select></div><div className="carField"><label>Next calibration due *</label><input name="next_calibration_date" type="date" defaultValue={asset?.next_calibration_date || ""} /><small>Enter explicitly, or calculate from a known last calibration and interval. No annual interval is assumed.</small></div><div className="carField"><label>Last recorded calibration</label><p>{asset?.last_calibration_date || "Not recorded"}</p></div><div className="carField full"><label>Basis for interval / due date *</label><textarea name="calibration_interval_basis" required maxLength={2000} defaultValue={asset?.calibration_interval_basis || ""} placeholder="Manufacturer, required accuracy/uncertainty, use, drift history, environment and intermediate checks." /></div><div className="carField full"><label>Measurement range / scope</label><input name="calibration_scope" defaultValue={asset?.calibration_scope || ""} /></div><div className="carField full"><label>Acceptance criteria / decision rule reference</label><textarea name="calibration_acceptance_criteria" defaultValue={asset?.calibration_acceptance_criteria || ""} /></div></div>
       <label className="carSwitch" style={{
            marginTop: 16
          }}><input type="checkbox" checked={calHistory} onChange={e => setCalHistory(e.target.checked)} /><span>Add an existing completed calibration / certificate</span></label><input type="hidden" name="initial_calibration_required" value={calHistory ? "true" : "false"} />
       {calHistory && <div className="carGrid ppm"><div className="carField"><label>Last calibration date *</label><input type="date" name="last_calibration_date" required /></div><div className="carField"><label>Calibration provider / laboratory *</label><input name="calibration_provider" required maxLength={180} /></div><div className="carField"><label>Certificate reference</label><input name="calibration_certificate_reference" maxLength={500} /></div><div className="carField"><label>Recorded result / review *</label><select name="calibration_result" defaultValue="not_assessed">{CALIBRATION_RESULTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select><small>Record the assessment against stated criteria; uploading a certificate does not approve equipment for use.</small></div><div className="carField full"><label>Calibration certificate / results</label><input type="file" name="calibration_file" accept=".pdf,.png,.jpg,.jpeg,.txt,.csv,.doc,.docx,.xls,.xlsx" /><small>Optional · maximum 2 MB. Review out-of-tolerance results and their impact on previous measurements.</small></div></div>}</>}
      </fieldset>;
  const changeFields = <fieldset className="carPpm"><legend>Management of Change</legend><label className="carSwitch"><input type="checkbox" name="change_control_required" value="true" defaultChecked={asset?.change_control_required !== false} /><span>Material changes to this asset require Management of Change screening</span></label><p>Changes to duty, location, safeguarding, capacity, process, controls or ownership should be screened before implementation.</p></fieldset>;
  if (recordEditor) {
    const disabled = pending || !requestId || !categories.length;
    return <DocumentRecordTabs initial={recordEditor.initial} tabs={recordEditor.tabs} beforeTabs={recordEditor.header} sectionLabel="Asset record sections">
      <InlineAssetForm action={action} pending={pending} path={recordEditor.path} disabled={disabled}>
        <style>{styles}</style>
        <Message state={state}/>
        {hiddenFields}
        <DocumentRecordActiveTabField name="asset_record_tab"/>
        <DocumentRecordPanel name="overview">
          <div className={editStyles.inlineAssetGrid}>
            <section className="carCard"><h2>Asset identity and ownership</h2>{identityFields}</section>
            <section className="carCard"><h2>Lifecycle &amp; status</h2>
              {recordEditor.lifecycle}
              {lifecycleFields}{changeFields}
            </section>
            {recordEditor.assurance}
          </div>
        </DocumentRecordPanel>
        <DocumentRecordPanel name="details">
          <div className={editStyles.inlineAssetGrid}>
            <section className="carCard"><h2>Maintenance schedule</h2>{ppmFields}</section>
            <section className="carCard"><h2>Calibration controls</h2>{calibrationFields}</section>
            {recordEditor.scheduled}
          </div>
        </DocumentRecordPanel>
        {recordEditor.workflow}
        <DocumentRecordPanel name="documents">
          <section className="carCard"><h2>Documented controls</h2>{documentFields}</section>
        </DocumentRecordPanel>
        {recordEditor.history}
      </InlineAssetForm>
    </DocumentRecordTabs>;
  }
  return <section className="carCard">
    <style>{styles}</style>
    <div className="carTitle"><div><h2>{editing ? "Edit controlled asset" : "Add a controlled company asset"}</h2><p className="carIntro">{editing ? "Update identification, ownership, location and maintenance controls. Changes remain linked to the same asset reference." : "The system assigns a unique reference automatically. Assign an accountable Company User before saving."}</p></div>{editing && <Link href="/portal/company/assets">Cancel edit</Link>}</div>
    <Message state={state} />
    <form action={action}>
      {hiddenFields}
      {identityFields}
      {documentFields}
      {ppmFields}
      {calibrationFields}
      {changeFields}
      {state?.success && !editing && <p><Link href="/portal/asset-management/register">Open Asset Register →</Link> · <a href="/portal/asset-management/new">Create another asset</a></p>}
      <div className="carActions"><button className="carButton" disabled={pending || !requestId || !categories.length || !editing && Boolean(state?.success)}>{pending ? "Saving asset…" : !editing && state?.success ? "Asset saved" : editing ? "Save asset changes" : "Add to Asset Register"}</button></div>
    </form>
  </section>;
}
function InlineAssetForm({ children, action, pending, path, disabled }) {
  const onInvalidCapture = useDocumentRecordValidation();
  const submit = event => {
    event.preventDefault();
    if (disabled) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };
  return <form onSubmit={submit} onInvalidCapture={onInvalidCapture}
    aria-label="Edit controlled asset" aria-busy={pending}>
    {children}
    <div className={editStyles.inlineAssetActions}>
      <span>Changes across the asset tabs save together.</span>
      <div className="carTitle">
        <DocumentRecordEditLink className={editStyles.inlineCancel} path={path} editing/>
        <button className="carButton" disabled={disabled}>{pending ? "Saving asset…" : "Save asset changes"}</button>
      </div>
    </div>
  </form>;
}

export function AssetMaintenanceForm({
  assets = [],
  people = [],
  suppliers = [],
  selectedAssetId = "",
}) {
  const [state, action, pending] = useActionState(recordAssetMaintenance, initialState);
  const [ownerType, setOwnerType] = useState("internal");
  const [maintenanceType, setMaintenanceType] = useState("planned");
  const today = new Date().toISOString().slice(0, 10);
  return <section className="carCard"><style>{styles}</style><h2>Plan or record maintenance</h2><p className="carIntro">Create a controlled PPM record. Enter a completion date only when the work has been completed.</p><Message state={state} /><form action={action}><div className="carGrid"><div className="carField full"><label>Company asset *</label><select name="asset_id" required defaultValue={assets.some(item => item.id === selectedAssetId && item.operational_status !== "retired") ? selectedAssetId : ""}><option value="" disabled>Select asset</option>{assets.filter(item => item.operational_status !== "retired").map(item => <option value={item.id} key={item.id}>{item.asset_reference} - {item.asset_name}</option>)}</select></div><div className="carField"><label>Maintenance type *</label><select name="maintenance_type" value={maintenanceType} onChange={e => setMaintenanceType(e.target.value)}><option value="planned">Planned maintenance</option><option value="inspection">Inspection</option><option value="calibration">Calibration</option><option value="statutory">Statutory examination</option><option value="repair">Repair</option><option value="breakdown">Breakdown</option><option value="other">Other</option></select></div><div className="carField"><label>Scheduled date *</label><input type="date" name="scheduled_date" required defaultValue={today} /></div><div className="carField"><label>Completed date</label><input type="date" name="completed_date" /></div>{maintenanceType === "calibration" && <><div className="carField"><label>Next calibration due</label><input type="date" name="calibration_next_due_date" /><small>Otherwise calculated from the asset calibration interval.</small></div><div className="carField"><label>Calibration result / review</label><select name="calibration_result" defaultValue="not_assessed">{CALIBRATION_RESULTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></div><div className="carField full"><label>Calibration acceptance criteria / decision rule reference</label><input name="calibration_acceptance_criteria" /><small>Required for an assessed result unless already recorded on this asset.</small></div></>}<div className="carField"><label>Maintenance delivery *</label><select name="maintenance_owner_type" value={ownerType} onChange={event => setOwnerType(event.target.value)}><option value="internal">Internal Facilities / Operations</option><option value="supplier">Approved supplier</option></select></div><div className="carField"><label>Internal maintenance owner *</label><select name="responsible_person_id" required defaultValue=""><option value="" disabled>Select Company User</option>{people.map(person => <option value={person.id} key={person.id}>{personLabel(person)}</option>)}</select></div>{ownerType === "supplier" && <div className="carField full"><label>Approved supplier *</label><select name="supplier_id" required defaultValue=""><option value="" disabled>{suppliers.length ? "Select supplier" : "No approved suppliers available"}</option>{suppliers.map(supplier => <option value={supplier.id} key={supplier.id}>{supplier.legal_name || supplier.name}</option>)}</select></div>}<div className="carField full"><label>Work completed / planned scope</label><textarea name="work_completed" placeholder="Record the planned scope or completed maintenance work." /></div><div className="carField full"><label>Evidence reference</label><input name="evidence_reference" placeholder="Certificate, report, work order or controlled-document reference" /></div><div className="carField full"><label>Maintenance paper / evidence file</label><input type="file" name="evidence_file" accept=".pdf,.png,.jpg,.jpeg,.txt,.csv,.doc,.docx,.xls,.xlsx" /><small>Upload a service report, certificate, work order, calibration record or inspection sheet. Maximum 10 MB. Do not upload passwords or secret keys.</small></div></div><div className="carActions"><button className="carButton" disabled={pending}>{pending ? "Saving record..." : "Save maintenance record"}</button></div></form></section>;
}
const styles = "\n.carRegisterPicker{width:100%;border:1px solid #bfd0dd;border-radius:10px;background:#fff;overflow:hidden}.carRegisterPicker>summary{display:flex;align-items:center;gap:12px;list-style:none;padding:13px 14px;min-height:48px;cursor:pointer;color:#173b59;background:#f7fbfd;font-size:13px;font-weight:800}.carRegisterPicker>summary::-webkit-details-marker{display:none}.carRegisterPicker>summary>span:first-child{flex:1}.carRegisterPicker[open]>summary{border-bottom:1px solid #d3e0e8}.carDocumentCount{white-space:nowrap;font-size:11px;border-radius:20px;background:#dff4ee;color:#08715f;padding:5px 9px}.carPickerChevron{font-size:20px;line-height:1}.carRegisterPicker[open] .carPickerChevron{transform:rotate(180deg)}.carRegisterBody{padding:14px}.carRegisterBody>label{display:block;font-size:12px;font-weight:800;color:#173b59;margin-bottom:7px}.carRegisterSearch{display:flex;gap:8px}.carRegisterSearch input{flex:1;min-width:0;min-height:44px;border:1px solid #bfd0dd;border-radius:8px;padding:10px 12px;font:inherit;font-size:13px;color:#173b59;background:#fff}.carRegisterSearch button{padding:8px 12px;border:1px solid #bfd0dd;border-radius:8px;background:#fff;color:#17436f;font-size:12px;font-weight:800;cursor:pointer}.carRegisterSearch button:disabled{opacity:.45;cursor:default}.carRegisterResults{font-size:11px;color:#61788e;line-height:1.5;margin:10px 0}.carRegisterOptions{display:grid;gap:6px;max-height:340px;overflow-y:auto;padding:2px}.carRegisterOption{display:flex;align-items:flex-start;gap:11px;padding:12px;border:1px solid #d5e2e9;border-radius:8px;background:#fff;cursor:pointer;min-width:0}.carRegisterOption.selected{border-color:#63baa8;background:#effaf5}.carRegisterOption>input{width:19px;height:19px;flex:0 0 19px;margin:2px 0 0;accent-color:#087f6c}.carRegisterOption>span{min-width:0;overflow-wrap:anywhere}.carRegisterOption strong{display:block;color:#143b59;font-size:12px}.carRegisterOption>span>span{display:block;color:#264b65;font-size:13px;line-height:1.45;margin-top:3px}.carRegisterOption small{display:block;font-size:11px;line-height:1.5;color:#627b90;margin-top:4px}.carRegisterEmpty{padding:16px;border:1px dashed #bfd0dd;border-radius:8px;color:#61788e;font-size:12px;line-height:1.6}.carDocumentPicker .carSelectedHeader{display:flex;align-items:center;justify-content:space-between;gap:12px;border:0;background:transparent;padding:4px 0;font-size:12px;color:#173b59}.carSelectedHeader>button{min-height:30px;padding:5px 9px;font-size:11px}.carSelectedDocs>.carDocumentUnavailable{background:#fff7e8;border-color:#e1c58c}.carRegisterPicker summary:focus-visible,.carRegisterSearch input:focus-visible,.carRegisterOption input:focus-visible{outline:3px solid #00a8b6;outline-offset:2px}@media(max-width:600px){.carRegisterSearch{flex-direction:column}.carRegisterPicker>summary{gap:8px;font-size:12px}.carRegisterBody{padding:10px}.carRegisterOption{padding:10px}.carDocumentCount{font-size:10px}}\n\n.carCard{background:#fff;border:1px solid #d4e1e9;border-radius:16px;padding:24px;box-shadow:0 10px 30px rgba(13,42,68,.05)}.carTitle{display:flex;justify-content:space-between;gap:16px}.carTitle a{height:max-content;padding:9px 12px;border:1px solid #c7d6e1;border-radius:8px;color:#17436f;text-decoration:none;font-weight:850}.carCard h2{margin:0;color:#071d3a}.carIntro{margin:6px 0 18px;color:#60778e;line-height:1.5}.carGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.carField{display:grid;gap:6px;align-content:start;min-width:0}.carField.full{grid-column:1/-1}.carField label,.carPpm legend{font-size:12px;font-weight:900;color:#102e4a}.carField input,.carField select,.carField textarea{width:100%;min-width:0;min-height:44px;padding:10px 12px;border:1px solid #bfd0dd;border-radius:9px;background:#fbfdff;color:#071d3a;font:inherit}.carField input[readonly]{background:#eef3f7;color:#587087}.carField textarea{min-height:88px;resize:vertical}.carField small{color:#6b8195;line-height:1.35}.carDocumentPicker{display:grid;gap:9px;margin-top:12px}.carDocumentPicker>label{font-size:12px;font-weight:900;color:#102e4a}.carPickerSearch{display:grid;grid-template-columns:minmax(150px,.9fr) minmax(220px,1.4fr) auto;gap:8px}.carPickerSearch input,.carPickerSearch select{width:100%;min-width:0;min-height:44px;padding:10px 12px;border:1px solid #bfd0dd;border-radius:9px;background:#fbfdff;color:#071d3a;font:inherit}.carPickerSearch button,.carSelectedDocs button{min-height:44px;padding:9px 14px;border:0;border-radius:9px;background:#1762a3;color:#fff;font-weight:900;cursor:pointer}.carPickerSearch button:disabled{opacity:.45;cursor:not-allowed}.carSelectedDocs{display:grid;gap:7px}.carSelectedDocs>div{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 12px;border:1px solid #cfe0e9;border-radius:9px;background:#f3f8fb;color:#173b59}.carSelectedDocs span,.carSelectedDocs small{display:block}.carSelectedDocs small{margin-top:3px;color:#6b8195}.carSelectedDocs button{min-height:34px;background:#fff;color:#a22f25;border:1px solid #efb5ae}.carSelectedDocs>p{margin:0;padding:12px;border:1px dashed #bfd0dd;border-radius:9px;color:#6b8195}.carDocumentPicker>small{color:#6b8195;line-height:1.35}.carModuleLink{display:inline-block;margin-top:12px;color:#1762a3;font-weight:850}.carPpm{margin:18px 0 0;padding:17px;border:1px solid #cfdee8;border-radius:12px}.carPpm legend{padding:0 7px;font-size:15px}.carPpm>p{margin:8px 0 0;color:#687f93;font-size:12px;line-height:1.5}.carGrid.ppm{margin-top:15px}.carSwitch{display:flex;gap:10px;align-items:center;font-weight:800;color:#173b59}.carSwitch input{width:20px;height:20px;accent-color:#087f6c}.carActions{display:flex;justify-content:flex-end;margin-top:18px}.carButton{min-height:44px;padding:11px 18px;border:0;border-radius:9px;background:#1762a3;color:#fff;font-weight:900;cursor:pointer}.carButton:disabled{opacity:.58;cursor:wait}.carMessage{margin:0 0 15px;padding:11px 13px;border-radius:9px;font-weight:800}.carMessage.error{background:#fff0ed;color:#a22f25;border:1px solid #efb5ae}.carMessage.success{background:#e9f8f3;color:#08715f;border:1px solid #9fdacb}@media(max-width:700px){.carGrid{grid-template-columns:1fr}.carField.full{grid-column:auto}.carPickerSearch{grid-template-columns:1fr}.carSelectedDocs>div{align-items:flex-start}.carTitle{display:grid}.carActions,.carButton{width:100%}.carCard{padding:18px}}\n\n/* Keep expanded categories in their own row and checkbox controls compact. */\n.carCategoryField{grid-column:1/-1}\n.carCategoryPicker{margin-top:0}\n.carCategoryOptions{grid-template-columns:repeat(auto-fit,minmax(220px,1fr));max-height:240px;gap:8px;align-content:start;overscroll-behavior:contain;scrollbar-gutter:stable}\n.carCategoryOptions .carRegisterOption{align-items:center;min-height:44px;padding:10px 12px;gap:10px}\n.carCategoryOptions .carRegisterOption strong{font-size:13px;line-height:1.4}\n.carCard .carRegisterOption>input[type=\"checkbox\"]{appearance:auto;width:18px;height:18px;min-width:18px;min-height:18px;max-width:18px;max-height:18px;flex:0 0 18px;padding:0;margin:0;align-self:center;border-radius:3px;accent-color:#087f6c}\n.carCategoryPicker>.carRegisterPicker{min-width:0}\n.carCategoryPicker>.carRegisterPicker>summary{min-height:46px}\n@media(max-width:700px){.carCategoryOptions{grid-template-columns:minmax(0,1fr);max-height:220px}.carCategoryField{grid-column:auto}}\n";


