import React, { useState } from "react";
import { useProgram } from "../store/useProgram";
import type { Use, Tier } from "../types";
import { deptColor, TIER_LABELS } from "../lib/palette";

const DEPT_OPTIONS = ["Work", "Focus", "Meeting", "Social", "Support", "Special"];
const TIER_OPTIONS: Tier[] = [1, 2, 3, 4, 5];

interface RowProps {
  use: Use;
  selected: boolean;
  onSelect: (id: string) => void;
}

function Row({ use, selected, onSelect }: RowProps) {
  const { updateUse, deleteUse } = useProgram();
  const [editing, setEditing] = useState<keyof Use | null>(null);

  function field<K extends keyof Use>(key: K, display: React.ReactNode, inputEl: React.ReactNode) {
    return editing === key ? (
      <td onBlur={() => setEditing(null)}>{inputEl}</td>
    ) : (
      <td onDoubleClick={() => setEditing(key)}>{display}</td>
    );
  }

  const dotStyle: React.CSSProperties = {
    display: "inline-block",
    width: 8, height: 8,
    borderRadius: "50%",
    background: deptColor(use.dept),
    marginRight: 6,
    flexShrink: 0,
  };

  return (
    <tr
      className={selected ? "row-selected" : ""}
      onClick={() => onSelect(use.id)}
    >
      <td style={{ paddingLeft: 8 }}>
        <span style={dotStyle} />
      </td>
      {field("name", use.name,
        <input
          autoFocus
          defaultValue={use.name}
          className="cell-input"
          onBlur={e => { updateUse(use.id, { name: e.target.value }); setEditing(null); }}
          onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        />
      )}
      {field("dept", use.dept,
        <select
          autoFocus
          defaultValue={use.dept}
          className="cell-input"
          onBlur={e => { updateUse(use.id, { dept: e.target.value }); setEditing(null); }}
          onChange={e => { updateUse(use.id, { dept: e.target.value }); setEditing(null); }}
        >
          {DEPT_OPTIONS.map(d => <option key={d}>{d}</option>)}
          <option value={use.dept}>{use.dept}</option>
        </select>
      )}
      {field("tier", TIER_LABELS[use.tier],
        <select
          autoFocus
          defaultValue={use.tier}
          className="cell-input"
          onBlur={e => { updateUse(use.id, { tier: Number(e.target.value) as Tier }); setEditing(null); }}
          onChange={e => { updateUse(use.id, { tier: Number(e.target.value) as Tier }); setEditing(null); }}
        >
          {TIER_OPTIONS.map(t => <option key={t} value={t}>{TIER_LABELS[t]}</option>)}
        </select>
      )}
      {field("area", use.area.toLocaleString(),
        <input
          autoFocus
          type="number"
          defaultValue={use.area}
          className="cell-input"
          onBlur={e => { updateUse(use.id, { area: Number(e.target.value) || use.area }); setEditing(null); }}
          onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        />
      )}
      {field("seats", use.seats || "—",
        <input
          autoFocus
          type="number"
          defaultValue={use.seats}
          className="cell-input"
          onBlur={e => { updateUse(use.id, { seats: Number(e.target.value) }); setEditing(null); }}
          onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        />
      )}
      <td>
        <button
          className="icon-btn delete-btn"
          onClick={e => { e.stopPropagation(); deleteUse(use.id); }}
          title="Delete"
          aria-label="Delete space"
        >×</button>
      </td>
    </tr>
  );
}

interface Props {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export function ProgramTable({ selectedId, onSelect }: Props) {
  const { uses, addUse } = useProgram();
  const totalArea = uses.reduce((s, u) => s + u.area, 0);
  const totalSeats = uses.reduce((s, u) => s + u.seats, 0);

  return (
    <div className="program-table-wrap">
      <div className="panel-header">
        <span className="panel-title">Program</span>
        <span className="panel-count">{uses.length} spaces</span>
      </div>
      <div className="table-scroll">
        <table className="program-table">
          <thead>
            <tr>
              <th style={{ width: 20 }}></th>
              <th>Space</th>
              <th>Dept</th>
              <th>Tier</th>
              <th className="num">SF</th>
              <th className="num">Seats</th>
              <th style={{ width: 28 }}></th>
            </tr>
          </thead>
          <tbody>
            {uses.map(u => (
              <Row
                key={u.id}
                use={u}
                selected={selectedId === u.id}
                onSelect={onSelect}
              />
            ))}
          </tbody>
          <tfoot>
            <tr className="totals-row">
              <td></td>
              <td colSpan={3} style={{ fontSize: 11, opacity: 0.6 }}>Totals</td>
              <td className="num">{totalArea.toLocaleString()}</td>
              <td className="num">{totalSeats || "—"}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
      <button className="add-use-btn" onClick={() => addUse()}>+ Add Space</button>
    </div>
  );
}
