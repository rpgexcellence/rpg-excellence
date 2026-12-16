import {ACCESS_LEVELS} from "../../../../lib/people-access";

export default function AerospacePermission({owner=false, confirmed=false, invitation=false}) {
  const status = invitation ? "No access by invitation"
    : !owner ? "No access to this organisation’s pilot"
    : confirmed ? "Admin · protected pilot" : "Platform administrator check required";
  return (
    <label>
      <span>Aerospace, Aviation &amp; Defence Assurance Hub · protected</span>
      <select aria-label="Aerospace Hub pilot access" disabled defaultValue="pilot">
        <option value="pilot">{status}</option>
        {ACCESS_LEVELS.map(([value, text]) => (
          <option key={value} value={value} disabled>
            {value === "contribute" ? "Contribute — Create / edit" : text}
          </option>
        ))}
      </select>
      <small>Preview only. The organisation owner must also be a platform administrator. Professional appointments and Incident permissions are managed separately.</small>
    </label>
  );
}
