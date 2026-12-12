'use client';

import {useEffect, useRef, useState} from 'react';
import styles from './publication-discovery.module.css';

const connectionUrl = '/api/portal/marketing/linkedin';

export default function LinkedInPublishing({post, placement, saveForConnection}) {
  const [connection, setConnection] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const length = Array.from(post).length;

  useEffect(() => {
    if (placement !== 'personal') return;
    const controller = new AbortController();
    fetch(connectionUrl, {cache: 'no-store', signal: controller.signal})
      .then(response => response.ok ? response.json() : {state: 'unavailable'})
      .then(setConnection)
      .catch(() => {
        if (!controller.signal.aborted) setConnection({state: 'unavailable'});
      });
    return () => controller.abort();
  }, [placement]);

  async function publish() {
    if (inFlight.current || connection?.state !== 'connected' || !post || length > 3000) return;
    inFlight.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(connectionUrl + '/publish', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({post, memberId: connection.memberId, reviewed: true}),
      });
      const result = await response.json();
      if (!response.ok || !result.published) {
        setMessage({text: result.error || 'RPG could not confirm whether the post was published.'});
        if (response.status === 409) {
          const latest = await fetch(connectionUrl, {cache: 'no-store'});
          if (latest.ok) setConnection(await latest.json());
        }
        return;
      }
      setMessage({
        text: result.reused ? 'This campaign was already published.' : 'Published to LinkedIn.',
        url: result.url,
      });
    } catch {
      setMessage({text: 'RPG could not confirm the publish result. Check your LinkedIn profile before retrying.'});
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function disconnect() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(connectionUrl, {method: 'DELETE'});
      if (!response.ok) throw Error();
      setConnection({state: 'disconnected'});
      setMessage({text: 'Your LinkedIn connection and RPG publishing records have been deleted.'});
    } catch {
      setMessage({text: 'The profile could not be disconnected. Try again.'});
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  if (placement !== 'personal') {
    return <p className={styles.muted}>Direct publishing is available for personal profiles. Use Copy full campaign for this destination.</p>;
  }

  const state = connection?.state;
  return <section aria-label="LinkedIn publishing" className={styles.linkedinPublishing}>
    <h3>Publish to LinkedIn</h3>
    {!state && <p role="status">Checking LinkedIn connection…</p>}
    {state === 'configuration_required' && <p>LinkedIn publishing needs the developer app credentials in Vercel.</p>}
    {state === 'storage_required' && <p>LinkedIn publishing needs the Supabase migration applied.</p>}
    {state === 'unavailable' && <p>RPG couldn’t check the LinkedIn connection. Refresh the page to try again.</p>}
    {(state === 'disconnected' || state === 'expired') && <>
      <p>{state === 'expired' ? 'Your LinkedIn authorisation has expired. Reconnect your profile.' : 'Connect the personal profile you want to publish from.'}</p>
      <p>When you connect or reconnect, RPG receives your LinkedIn name, member ID and access token. RPG uses these to show your destination and send the post you choose to publish. The token is encrypted. Disconnect to withdraw consent and delete this data from RPG. See the <a href="/en/privacy#linkedin-publishing">Privacy Notice</a> and <a href="/en/terms">Terms</a>.</p>
      <form method="post" action={connectionUrl + '/connect'} onSubmit={saveForConnection}>
        <label className={styles.consent}>
          <input type="checkbox" name="linkedinConsent" value="yes" required/>
          I agree to connect LinkedIn and allow RPG to use my data as described above.
        </label>
        <div className={styles.controls}>
          <button type="submit">{state === 'expired' ? 'Reconnect LinkedIn' : 'Connect LinkedIn'}</button>
          {state === 'expired' && <button type="button" onClick={disconnect} disabled={busy}>Disconnect and delete data</button>}
        </div>
      </form>
    </>}
    {state === 'connected' && <>
      <p>Publish publicly as <strong>{connection.name}</strong>.</p>
      {length > 3000 && <p>Shorten the campaign to 3,000 characters or fewer. Current length {length.toLocaleString('en-GB')}.</p>}
      <div className={styles.controls}>
        <button type="button" className={styles.primaryAction} onClick={publish} disabled={busy || !post || length > 3000}>
          {busy ? 'Working…' : 'Publish to LinkedIn'}
        </button>
        <button type="button" onClick={disconnect} disabled={busy}>Disconnect and delete data</button>
      </div>
    </>}
    {message && <p role="status">{message.text}{message.url && <> <a href={message.url} target="_blank" rel="noopener noreferrer">View post</a></>}</p>}
  </section>;
}
