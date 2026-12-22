"use client";

import { useState, type ReactNode } from "react";
import { Columns3, List, Plus } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { SiAirbnb, SiDropbox, SiGithub, SiLinear, SiNotion, SiSpotify, SiStripe, SiVercel } from "react-icons/si";
import type { IconType } from "react-icons";
import { APPLICATION_STATUS_OPTIONS } from "@/lib/application-status";
import type { ApplicationStatus } from "@/app/generated/prisma/enums";
import "./board.css";

// All logos are bundled locally. Never send a user's company names to a logo API.
const logos = new Map<string, [IconType, string]>([
  ["notion", [SiNotion, "#131317"]],
  ["google", [FcGoogle, ""]],
  ["linear", [SiLinear, "#5e60d9"]],
  ["spotify", [SiSpotify, "#17bf58"]],
  ["airbnb", [SiAirbnb, "#fb4f66"]],
  ["stripe", [SiStripe, "#6455ff"]],
  ["github", [SiGithub, "#171720"]],
  ["dropbox", [SiDropbox, "#1261ff"]],
  ["vercel", [SiVercel, "#161619"]],
]);

export function CompanyMark({ company }: { company: string }) {
  const logo = logos.get(company.trim().toLowerCase());
  if (!logo) return <span aria-hidden className="company-mark monogram">{Array.from(company.trim())[0]?.toUpperCase()}</span>;
  const [Icon, color] = logo;
  return <span aria-hidden className="company-mark"><Icon color={color} size={25} /></span>;
}

export type Layout = "board" | "list";

export function ViewToggle({ value, onChange }: { value: Layout; onChange: (layout: Layout) => void }) {
  return (
    <div className="segmented view-toggle" role="group" aria-label="Application view">
      {([["board", Columns3, "Board"], ["list", List, "List"]] as const).map(([layout, Icon, label]) => (
        <button type="button" key={layout} aria-label={label + " view"} aria-pressed={value === layout} title={label + " view"}
          onClick={() => onChange(layout)}>
          <Icon size={16} aria-hidden /><span>{label}</span>
        </button>
      ))}
    </div>
  );
}

type BoardItem = { id: string; status: ApplicationStatus };

export function Board<T extends BoardItem>({ items, renderItem, onAdd, onMove, filter }: {
  items: T[];
  renderItem: (item: T) => ReactNode;
  onAdd?: (status: ApplicationStatus) => void;
  onMove: (item: T, status: ApplicationStatus) => void;
  filter?: ApplicationStatus;
}) {
  const [dragged, setDragged] = useState<T | null>(null);
  const [over, setOver] = useState<ApplicationStatus | null>(null);
  return (
    <div className="board-grid" aria-label="Applications by status" role="group">
      {APPLICATION_STATUS_OPTIONS.map(({ value, label }) => {
        const entries = items.filter(item => item.status === value);
        const closed = value === "REJECTED" || value === "WITHDRAWN";
        if (filter ? value !== filter : closed && !entries.length) return null;
        return (
          <section className="board-lane" key={value} aria-label={label} data-stage={value}
            data-target={over === value && dragged?.status !== value}
            onDragOver={event => {
              if (!dragged) return;
              event.preventDefault();
              setOver(value);
            }}
            onDragLeave={event => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
            }}
            onDrop={event => {
              if (!dragged) return;
              event.preventDefault();
              if (dragged.status !== value) onMove(dragged, value);
              setDragged(null);
              setOver(null);
            }}>
            <div className="lane-heading">
              <span className="lane-dot" />
              <h3>{label}</h3>
              <span className="lane-count">{entries.length}</span>
              {onAdd && (
                <button type="button" aria-label={`Add to ${label}`} title={`Add to ${label}`} onClick={() => onAdd(value)}>
                  <Plus size={17} aria-hidden />
                </button>
              )}
            </div>
            <ul className="space-y-2.5">
              {entries.map(item => (
                <li key={item.id} draggable
                  className="job-card"
                  data-dragging={dragged?.id === item.id}
                  onDragStart={event => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", item.id);
                    setDragged(item);
                  }}
                  onDragEnd={() => { setDragged(null); setOver(null); }}>
                  {renderItem(item)}
                </li>
              ))}
            </ul>
            {!entries.length && <p className="lane-empty">No applications</p>}
          </section>
        );
      })}
    </div>
  );
}
