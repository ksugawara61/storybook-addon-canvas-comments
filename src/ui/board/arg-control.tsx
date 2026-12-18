/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import React from "react";
import { useEffect, useState } from "react";
import type { ArgField } from "../../domain/board/arg-fields.ts";
import { type ArgValue, encodeArgValue, isSafeArgString } from "../../domain/board/args-param.ts";
import { inputStyle, type Theme } from "./styles.ts";

export const ArgControl = ({
  current,
  field,
  name,
  overridden,
  set,
  theme,
}: {
  current: ArgValue;
  field: ArgField;
  /** The accessible name of the input. */
  name: string;
  overridden: boolean;
  set: (value: ArgValue) => void;
  theme: Theme;
}) => {
  const value = overridden
    ? current
    : (field.defaultValue ?? (field.defaultSummary === "true" || undefined));
  switch (field.kind) {
    case "boolean":
      return (
        <label
          style={{ alignItems: "center", display: "flex", gap: 6 }}
        >
          <input
            aria-label={name}
            checked={value === true}
                onChange={(event) => set(event.target.checked)}
            type="checkbox"
          />
          <span style={{ color: theme.textMutedColor, fontSize: 11 }}>
            {value === true ? "true" : "false"}
          </span>
        </label>
      );
    case "select": {
      const index = overridden
        ? field.options.findIndex((option) => option.value === current)
        : -1;
      return (
        <select
          aria-label={name}
            onChange={(event) => {
            const option = field.options[Number(event.target.value)];
            if (option) {
              set(option.value);
            }
          }}
          style={inputStyle(theme)}
          value={index === -1 ? "" : String(index)}
        >
          <option value="">
            {placeholderOf(field)
              ? `(default: ${placeholderOf(field)})`
              : "(default)"}
          </option>
          {field.options.map((option, i) => (
            <option key={String(option.value)} value={String(i)}>
              {option.label}
            </option>
          ))}
        </select>
      );
    }
    case "number":
      return (
        <DraftInput
            name={name}
          onCommit={(text) => {
            if (text.trim() === "") {
              return;
            }
            const next = Number(text);
            if (Number.isFinite(next)) {
              set(next);
            }
          }}
          placeholder={placeholderOf(field)}
          theme={theme}
          type="number"
          validate={() => undefined}
          value={overridden && typeof current === "number" ? String(current) : ""}
          inputProps={{ max: field.max, min: field.min, step: field.step }}
        />
      );
    case "color":
    case "text":
      return (
        <DraftInput
            name={name}
          onCommit={(text) => {
            if (text !== "") {
              set(text);
            }
          }}
          placeholder={placeholderOf(field)}
          theme={theme}
          type="text"
          validate={(text) => {
            if (text === "" || isSafeArgString(text)) {
              return undefined;
            }
            return encodeArgValue(text) === undefined
              ? "Cannot contain ; or start with !"
              : "Storybook ignores URL args with characters other than letters, numbers, spaces, _ and -.";
          }}
          value={overridden && current !== undefined && current !== null ? String(current) : ""}
        />
      );
  }
};

/** The value the story renders with when the frame does not override it. */
const placeholderOf = (field: ArgField): string =>
  field.defaultValue === undefined || field.defaultValue === null
    ? field.defaultSummary.replace(/^"(.*)"$/, "$1")
    : String(field.defaultValue);

/** An input that applies its value on blur or Enter, so the frame does not reload on every key. */
const DraftInput = ({
  inputProps,
  name,
  onCommit,
  placeholder,
  theme,
  type,
  validate,
  value,
}: {
  inputProps?: { max?: number; min?: number; step?: number };
  name: string;
  onCommit: (text: string) => void;
  placeholder: string;
  theme: Theme;
  type: "number" | "text";
  validate: (text: string) => string | undefined;
  value: string;
}) => {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const problem = validate(draft);
  const commit = () => {
    if (draft !== value) {
      onCommit(draft);
    }
  };
  return (
    <div>
      <input
        aria-invalid={problem ? true : undefined}
        aria-label={name}
        onBlur={commit}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            commit();
          }
        }}
        placeholder={placeholder}
        style={{
          ...inputStyle(theme),
          ...(problem ? { borderColor: "#dc2626" } : {}),
        }}
        type={type}
        value={draft}
        {...inputProps}
      />
      {problem ? (
        <div style={{ color: "#dc2626", fontSize: 10, marginTop: 2 }}>
          {problem}
        </div>
      ) : null}
    </div>
  );
};

export const RawArgsInput = ({
  args,
  label,
  onChange,
  theme,
}: {
  args: string;
  label: string;
  onChange: (args: string) => void;
  theme: Theme;
}) => {
  const [draft, setDraft] = useState(args);
  useEffect(() => setDraft(args), [args]);
  const commit = () => {
    if (draft !== args) {
      onChange(draft);
    }
  };
  return (
    <input
      aria-label={label}
      onBlur={commit}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          commit();
        }
      }}
      placeholder="label:Save;disabled:!true"
      style={inputStyle(theme)}
      value={draft}
    />
  );
};

export const hintStyle = (theme: Theme) => ({
  color: theme.textMutedColor,
  fontSize: 10,
  margin: "4px 0 0",
});
