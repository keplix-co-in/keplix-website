"use client";
import { useState, type ComponentProps } from "react";

/** Password box with an eye button. Hidden by default; the button shows the typed password and hides it again. */
export function PasswordInput({ style, ...rest }: Omit<ComponentProps<"input">, "type">) {
  const [show, setShow] = useState(false);
  return (
    <span style={{ position: "relative", display: "block", width: "100%" }}>
      <input {...rest} type={show ? "text" : "password"} className="kx-pw" autoCapitalize="none" autoCorrect="off" spellCheck={false}
        style={{ ...style, paddingRight: "50px" }} />
      {/* preventDefault on mouse down keeps the cursor (and the phone keyboard) in the password box */}
      <button type="button" aria-label={show ? "Hide password" : "Show password"} aria-controls={rest.id}
        onMouseDown={(e) => e.preventDefault()} onClick={() => setShow((s) => !s)}
        style={{ position: "absolute", top: 0, bottom: 0, right: "2px", width: "46px", display: "flex", alignItems: "center", justifyContent: "center", border: 0, borderRadius: "12px", background: "transparent", boxShadow: "none", color: "#5f594f", cursor: "pointer", padding: 0 }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" />
          {show ? <path d="M3 3l18 18" /> : null}
        </svg>
      </button>
    </span>
  );
}
