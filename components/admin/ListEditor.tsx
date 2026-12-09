"use client";

import { useEffect, useRef, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import clsx from "clsx";
import GripIcon from "./GripIcon";

type Item = { id: string; value: string };

let counter = 0;
const nextId = () => `item-${++counter}`;
const toItems = (values: string[]): Item[] => values.map((value) => ({ id: nextId(), value }));

/**
 * Edits a list of short strings: one input per item, drag to reorder,
 * Enter adds an item below, Backspace on an empty item removes it,
 * Alt+↑/↓ moves an item, and pasting several lines adds one item per line.
 */
export default function ListEditor({
  label,
  hint,
  value,
  onChange,
  placeholder = "Add an item",
  badgeFirst,
  badgeLabel,
}: {
  label: string;
  hint?: string;
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  /** Mark the first N items, e.g. the highlights shown on the home card. */
  badgeFirst?: number;
  badgeLabel?: string;
}) {
  const [items, setItems] = useState<Item[]>(() => toItems(value));
  const [focusId, setFocusId] = useState<string | null>(null);
  const inputs = useRef(new Map<string, HTMLInputElement>());
  const newInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!focusId) return;
    inputs.current.get(focusId)?.focus();
    setFocusId(null);
  }, [focusId, items]);

  function commit(next: Item[]) {
    setItems(next);
    onChange(next.map((item) => item.value));
  }

  function update(id: string, value: string) {
    commit(items.map((item) => (item.id === id ? { ...item, value } : item)));
  }

  function insertAfter(index: number, values: string[]) {
    const created = toItems(values);
    commit([...items.slice(0, index + 1), ...created, ...items.slice(index + 1)]);
    setFocusId(created[created.length - 1]?.id ?? null);
  }

  function remove(index: number, focus: "prev" | "next" | "none" = "none") {
    const next = items.filter((_, i) => i !== index);
    commit(next);
    if (focus === "prev") setFocusId(next[Math.max(0, index - 1)]?.id ?? null);
    if (focus === "next") setFocusId(next[index]?.id ?? null);
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    commit(next);
    setFocusId(next[target].id);
  }

  function onItemKeyDown(event: React.KeyboardEvent<HTMLInputElement>, index: number) {
    const item = items[index];
    if (event.key === "Enter") {
      event.preventDefault();
      insertAfter(index, [""]);
    } else if (event.key === "Backspace" && item.value === "") {
      event.preventDefault();
      remove(index, index > 0 ? "prev" : "next");
    } else if (event.altKey && event.key === "ArrowUp") {
      event.preventDefault();
      move(index, -1);
    } else if (event.altKey && event.key === "ArrowDown") {
      event.preventDefault();
      move(index, 1);
    }
  }

  function onPaste(event: React.ClipboardEvent<HTMLInputElement>, index: number | null) {
    const text = event.clipboardData.getData("text");
    if (!text.includes("\n")) return;
    event.preventDefault();
    const lines = text
      .split("\n")
      .map((line) => line.replace(/^\s*[-*•]\s*/, "").trim())
      .filter(Boolean);
    if (index === null) {
      const created = toItems(lines);
      commit([...items, ...created]);
      if (newInput.current) newInput.current.value = "";
      return;
    }
    if (items[index].value === "") {
      const [first, ...rest] = lines;
      const replaced = items.map((item, i) => (i === index ? { ...item, value: first } : item));
      const created = toItems(rest);
      commit([...replaced.slice(0, index + 1), ...created, ...replaced.slice(index + 1)]);
    } else {
      insertAfter(index, lines);
    }
  }

  function addFromNewInput() {
    const value = newInput.current?.value.trim();
    if (!value) return;
    const created = toItems([value]);
    commit([...items, ...created]);
    if (newInput.current) newInput.current.value = "";
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="section-tag">{label}</span>
        <span className="font-mono text-[11px] text-muted">{items.filter((i) => i.value.trim()).length}</span>
      </div>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}

      <Reorder.Group
        axis="y"
        values={items}
        onReorder={commit}
        className="mt-3 space-y-1.5"
      >
        {items.map((item, index) => (
          <Row
            key={item.id}
            item={item}
            badge={badgeFirst !== undefined && index < badgeFirst ? badgeLabel : undefined}
            inputRef={(el) => {
              if (el) inputs.current.set(item.id, el);
              else inputs.current.delete(item.id);
            }}
            onChange={(value) => update(item.id, value)}
            onKeyDown={(event) => onItemKeyDown(event, index)}
            onPaste={(event) => onPaste(event, index)}
            onRemove={() => remove(index)}
            onMove={(delta) => move(index, delta)}
            canMoveUp={index > 0}
            canMoveDown={index < items.length - 1}
          />
        ))}
      </Reorder.Group>

      <div className="mt-1.5 flex items-center gap-2 rounded-sm border border-dashed border-line px-2 focus-within:border-ember/60">
        <span className="w-5 text-center text-muted" aria-hidden>
          +
        </span>
        <input
          ref={newInput}
          placeholder={placeholder}
          aria-label={`Add to ${label}`}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addFromNewInput();
            }
          }}
          onBlur={addFromNewInput}
          onPaste={(event) => onPaste(event, null)}
          className="w-full bg-transparent py-2 text-sm outline-none placeholder:text-muted/60"
        />
      </div>
    </div>
  );
}

function Row({
  item,
  badge,
  inputRef,
  onChange,
  onKeyDown,
  onPaste,
  onRemove,
  onMove,
  canMoveUp,
  canMoveDown,
}: {
  item: Item;
  badge?: string;
  inputRef: (el: HTMLInputElement | null) => void;
  onChange: (value: string) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  onPaste: (event: React.ClipboardEvent<HTMLInputElement>) => void;
  onRemove: () => void;
  onMove: (delta: number) => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  const controls = useDragControls();

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      className="group relative flex items-center gap-2 rounded-sm border border-line bg-card px-2 focus-within:border-ember/60"
    >
      <button
        type="button"
        aria-label="Drag to reorder"
        onPointerDown={(event) => {
          event.preventDefault();
          controls.start(event);
        }}
        className="grid w-5 shrink-0 cursor-grab touch-none place-items-center text-muted hover:text-text active:cursor-grabbing"
      >
        <GripIcon />
      </button>
      <input
        ref={inputRef}
        value={item.value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        className="w-full bg-transparent py-2 text-sm outline-none"
      />
      {badge && (
        <span className="shrink-0 rounded-sm bg-ember/15 px-1.5 py-0.5 font-mono text-[10px] text-ember">
          {badge}
        </span>
      )}
      <div className="flex shrink-0 items-center opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        <IconButton label="Move up" disabled={!canMoveUp} onClick={() => onMove(-1)}>
          ↑
        </IconButton>
        <IconButton label="Move down" disabled={!canMoveDown} onClick={() => onMove(1)}>
          ↓
        </IconButton>
        <IconButton label="Remove" onClick={onRemove} danger>
          ×
        </IconButton>
      </div>
    </Reorder.Item>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={clsx(
        "h-7 w-7 rounded-sm text-sm text-muted disabled:opacity-30",
        danger ? "hover:text-ember" : "hover:text-text",
      )}
    >
      {children}
    </button>
  );
}
