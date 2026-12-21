export default function AerospacePermission({owner=false, confirmed=false, invitation=false}) {
 const status=invitation?"No Hub access by invitation":!owner?"Notifications and assigned operational modules only":confirmed?"Owner access · eligible plan":"Owner access depends on an eligible plan";
 return <label><span>Aerospace, Aviation &amp; Defence Assurance Hub</span><select aria-label="Aerospace Hub access" disabled value="owner"><option value="owner">{status}</option></select><small>Hub portfolio access is restricted to the entitled company owner. Aviation appointments and assigned notification and operational module access are managed separately.</small></label>;
}
