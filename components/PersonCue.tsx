import { type PersonCue } from "@/lib/content";

export function PersonCueCard({ cue }: { cue: PersonCue }) {
  return (
    <aside className="cue">
      <p className="kicker">{cue.framework}</p>
      <p className="cue-ask">{cue.show}</p>
    </aside>
  );
}
