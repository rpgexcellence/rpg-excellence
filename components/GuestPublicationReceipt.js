"use client";
import { useEffect, useRef, useState } from "react";

export default function GuestPublicationReceipt({ sessionId, alreadySent }) {
  const [status, setStatus] = useState(alreadySent ? "sent" : "sending");
  const inFlight = useRef(false);
  async function send() {
    if (inFlight.current) return;
    inFlight.current = true;
    setStatus("sending");
    try {
      const response = await fetch("/api/publications/guest/receipt", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ sessionId }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.sent) throw new Error();
      setStatus("sent");
    } catch { setStatus("failed"); }
    finally { inFlight.current = false; }
  }
  useEffect(() => { if (!alreadySent) void send(); }, [sessionId, alreadySent]);
  return <div role="status" style={{background:"#edf4fa",padding:15,borderRadius:10,margin:"18px 0"}}>
    {status === "sent" ? <p style={{margin:0}}>Your order confirmation and private download link have been sent to your purchase email. Check your junk folder if needed.</p> :
      status === "sending" ? <p style={{margin:0}}>Preparing your order confirmation email…</p> :
      <><p>We could not confirm email delivery. You can still download the files below.</p><button className="button" type="button" onClick={send}>Retry confirmation email</button></>}
  </div>;
}
