import { useState } from "react";

// for when something's off like someone took your stuff or it's not theirs
// front end only for now, nothing gets sent yet
export function ReportProblem() {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");

  return (
    <section className="report-problem" aria-label="Report a problem">
      <span className="report-problem__phone" aria-hidden="true" />
      <div className="report-problem__body">
        <p className="report-problem__text">Someone claimed it but it's not theirs? Can't find your item?</p>
        <button className="report-problem__button" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          Something wrong? Report a problem.
        </button>
        {open && !sent && (
          <form className="report-problem__form" onSubmit={(event) => { event.preventDefault(); setSent(true); }}>
            <label className="field">
              <span>What happened?</span>
              <textarea value={message} required placeholder="e.g. someone picked up my jacket but it's not theirs" onChange={(event) => setMessage(event.target.value)} />
            </label>
            <button className="primary-button" type="submit">Send</button>
          </form>
        )}
        {sent && <p className="report-problem__thanks" role="status">Got it, thanks for letting us know.</p>}
      </div>
    </section>
  );
}
