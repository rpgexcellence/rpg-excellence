"use client";

import { useState } from "react";
import { applicableAuditDepartments } from "../../../lib/audit-departments";

export default function ProgrammeSiteIdentity({ profiles, site, countries, linksAvailable, departments, departmentFieldsAvailable }) {
  const [profileId, setProfileId] = useState(site?.organization_site_id || "");
  const [type, setType] = useState(site?.site_type || "operational");
  const profile = profiles.find((item) => item.id === profileId);
  const eligibleDepartments = applicableAuditDepartments(departments, profileId);
  const [selectedDepartments, setSelectedDepartments] = useState(site?.department_ids || []);
  const linked = Boolean(site?.organization_site_id);
  const manual = !linksAvailable || (!profileId && (Boolean(site) || ["central_function", "remote", "temporary"].includes(type)));

  return <>
    {linksAvailable && <label className="iapField">
      <span>Administration Site Profile</span>
      {linked ? <>
        <input type="hidden" name="organization_site_id" value={profileId} />
        <input readOnly value={[profile?.site_reference || site.site_code, profile?.site_name || site.site_name].join(" | ")} />
      </> : <select name="organization_site_id" value={profileId} onChange={(event) => setProfileId(event.target.value)}
        required={!site && !manual}>
        <option value="">Select a Site Profile</option>
        {profiles.map((item) => <option key={item.id} value={item.id}>{item.site_reference} | {item.site_name}</option>)}
      </select>}
      <small>Manage site identity in <a href="/portal/company/sites">Administration Site Profile</a>.</small>
    </label>}
    <label className="iapField">
      <span>Location type</span>
      <select name="site_type" value={type} onChange={(event) => setType(event.target.value)}>
        <option value="head_office">Head office</option>
        <option value="central_function">Central function</option>
        <option value="operational">Operational site</option>
        <option value="remote">Remote location</option>
        <option value="temporary">Temporary site</option>
      </select>
    </label>
    {manual && <>
      <label className="iapField">
        <span>Site code *</span>
        <input name="site_code" required placeholder="e.g. UK-CAM" defaultValue={site?.site_code || ""} />
      </label>
      <label className="iapField">
        <span>Site / function name *</span>
        <input name="site_name" required defaultValue={site?.site_name || ""} />
      </label>
      <label className="iapField">
        <span>Country</span>
        <input name="country" list="iap-country-list" autoComplete="off" defaultValue={site?.country || ""} />
        <datalist id="iap-country-list">{countries.map((country) => <option key={country} value={country} />)}</datalist>
      </label>
    </>}
    {profileId && <label className="iapField">
      <span>Country</span>
      <input readOnly value={profile?.country || site?.country || ""} />
    </label>}
    {departmentFieldsAvailable ? <fieldset className="iapField" style={{ gridColumn: "1 / -1", minWidth: 0 }}>
      <legend>Departments in audit scope</legend>
      <input type="hidden" name="department_selection_present" value="1" />
      <small>Choose the departments covered by this location. Manage the register in <a href="/portal/company/departments">Administration Departments</a>.</small>
      {site?.business_unit && <small>Previous business unit: {site.business_unit}</small>}
      {eligibleDepartments.length ? <div className="iapStandardGrid">
        {eligibleDepartments.map((department) => <label className="iapCheck" key={department.id}>
          <input type="checkbox" name="department_ids" value={department.id}
            checked={selectedDepartments.includes(department.id)}
            onChange={(event) => {
              const checked = event.target.checked;
              setSelectedDepartments((current) => checked
                ? [...current, department.id]
                : current.filter((id) => id !== department.id));
            }} />
          <span>{department.code} | {department.name}</span>
        </label>)}
      </div> : <small>No active departments apply. Select a Site Profile or check the department settings.</small>}
      {selectedDepartments.some((id) => !eligibleDepartments.some((department) => department.id === id)) &&
        <small>Some previous selections are unavailable for this location and will be removed when you save.</small>}
    </fieldset> : <label className="iapField">
      <span>Business unit</span>
      <input name="business_unit" defaultValue={site?.business_unit || ""} />
    </label>}
  </>;
}
