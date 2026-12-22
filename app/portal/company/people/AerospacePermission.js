import {ACCESS_LEVELS} from "../../../../lib/people-access";
export default function AerospacePermission({owner=false,confirmed=false,invitation=false,system=false,level="none",eligible=false}) {
 const assignable=!owner&&!invitation&&system&&eligible;
 return <label><span>Aerospace, Aviation &amp; Defence Assurance Hub{owner?" · protected":""}</span>
 {assignable?<select aria-label="Aerospace Hub access" name="module_aerospace_hub" defaultValue={level}>{ACCESS_LEVELS.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>:<select aria-label="Aerospace Hub access" disabled value="status"><option value="status">{owner?(confirmed?"Owner access · eligible plan":"Owner access depends on eligible plan"):invitation?"Assign after account activation":!system?"Active System User required":"Professional or Consultant company entitlement required"}</option></select>}
 <small>Organisation-wide portfolio grant. Individual site, department and record permissions remain enforced in linked modules. Hub access does not appoint a regulatory role or authorise authority approval.</small></label>;
}
