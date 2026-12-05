import React, { useEffect, useRef, useState } from "react";

// Show the order code and support automatic or manual copying.
export default function JoimCodeCard({ orderId, joinCode }) {
  const codeRef = useRef(null);
  const mountedRef = useRef(null);
  const [copyStatus, setCopyStatus] = useState("idle");

  const inputId = `join-code${orderId}`;

  // Ignore copy replies after leaving this order
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Select the code so the user can copy it manually.
  function selectCode() {
    codeRef.current?.focus();
    codeRef.current?.select();
  }

  // Copy the code or selcet it when clipboard access fails.
  async function handleCopy() {
    if (!mountedRef.current || copyStatus === "copying") return;

    setCopyStatus("copying");

    try {
      if (typeof navigator.clipboard?.writeText !== "function") {
        selectCode();
        setCopyStatus("manual");
        return;
      }

      await navigator.clipboard.writeText(joinCode);

      if (mountedRef.current) {
        setCopyStatus("copied");
      }
    } catch {
      if (!mountedRef.current) return;

      selectCode();
      setCopyStatus("manual");
    }
  }

  return (
    <section className="detail-card join-code-card">
      <p className="eyebrow">BETTER TOGETHER</p>
      <h3>Invite your people</h3>
      <p className="muted">Share this code so your group can join the order.</p>

      <label htmlFor={inputId}>Join code</label>

      <div className="join-code-field">
        <input
          id={inputId}
          ref={codeRef}
          type="text"
          value={joinCode}
          readOnly
          dir="ltr"
          onClick={selectCode}
        />

        <button
          className="button-primary"
          type="button"
          onClick={handleCopy}
          disabled={copyStatus === "copying"}
        >
          {copyStatus === "copying" ? "Copying..." : "Copy code"}
        </button>
      </div>

      {copyStatus === "copied" && <p role="status">Code copied.</p>}

      {copyStatus === "manual" && (
        <p role="status">Copy the selected code manually.</p>
      )}
    </section>
  );
}
