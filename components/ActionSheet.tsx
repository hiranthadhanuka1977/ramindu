"use client";

import { ui } from "@/lib/content";
import { useScript } from "@/lib/useScript";
import { useSession } from "@/lib/session";

export function ActionSheet() {
  const { openActionId, session, hideAction, markActionDone } = useSession();
  const { actions } = useScript();
  if (!openActionId) return null;
  const action = actions[openActionId];
  if (!action) return null;
  const current = openActionId === session.actionId;

  return (
    <div className="sheet-wrap">
      <button className="scrim" type="button" aria-label={ui.close} onClick={hideAction} />
      <section className="sheet" role="dialog" aria-labelledby="action-title">
        <p className="kicker">{current ? ui.current : ui.earlier}</p>
        <h2 id="action-title" className="sheet-title">
          {action.title}
        </h2>
        <p className="body">{action.detail}</p>
        <p className="measure">
          <span>{ui.measure}</span>
          {action.measure}
        </p>
        <div className="sheet-actions">
          {current && session.actionStatus === "open" ? (
            <button className="btn primary" type="button" onClick={markActionDone}>
              {ui.markDone}
            </button>
          ) : null}
          {current && session.actionStatus === "done" ? (
            <p className="done-flag">{ui.done}</p>
          ) : null}
          <button className="btn ghost" type="button" onClick={hideAction}>
            {ui.close}
          </button>
        </div>
      </section>
    </div>
  );
}
