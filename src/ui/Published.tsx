import type { PublishedKind } from "./format";
import { Missing } from "./Evidence";
import { formatPublished } from "./format";

export function PublishedFigure(props: {
  value: number | null;
  kind: PublishedKind;
  scoreUnit?: string | null;
  effort?: string | null;
  prominent?: boolean;
}) {
  if (props.value === null) {
    return <Missing title="Este esfuerzo no publica este dato." />;
  }
  const unit = props.kind === "score" ? (props.scoreUnit ?? null) : null;
  const showUnit = unit !== null && unit !== "percent";
  return (
    <>
      <span className={props.prominent ? "coding-value" : undefined}>
        {formatPublished(props.value, props.kind, unit)}
      </span>
      {props.effort ? <span className="meta">{props.effort}</span> : null}
      {showUnit ? <span className="meta">{unit}</span> : null}
    </>
  );
}
