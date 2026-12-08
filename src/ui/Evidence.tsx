import type { EvidenceKind } from "../domain/schema";
import { evidenceLabel } from "./format";

export function Evidence({ kind }: { kind: EvidenceKind }) {
  return <span className={`evidence evidence-${kind}`}>{evidenceLabel(kind)}</span>;
}

export function Missing(props: { title?: string }) {
  return (
    <span className="missing" title={props.title ?? "El proveedor no publicó esta cifra."}>
      No publicado
    </span>
  );
}
