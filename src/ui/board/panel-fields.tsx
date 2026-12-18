/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import React from "react";
import type { ReactNode } from "react";
import { useTheme } from "storybook/theming";
import { inputStyle } from "./styles.ts";

export const Section = ({
  action,
  children,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  title: string;
}) => {
  const theme = useTheme();
  return (
    <section
      style={{ borderBottom: `1px solid ${theme.appBorderColor}`, padding: 12 }}
    >
      <div
        style={{
          alignItems: "center",
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 8,
        }}
      >
        <h2 style={{ fontSize: 12, fontWeight: 700, margin: 0 }}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
};

export const Field = ({
  as: Tag = "label",
  children,
  label,
}: {
  /** A `div` for fields with several inputs, which a single label cannot name. */
  as?: "div" | "label";
  children: ReactNode;
  label: string;
}) => {
  const theme = useTheme();
  return (
    <Tag style={{ display: "block", marginBottom: 10 }}>
      <span
        style={{
          color: theme.textMutedColor,
          display: "block",
          fontSize: 11,
          marginBottom: 4,
        }}
      >
        {label}
      </span>
      {children}
    </Tag>
  );
};

export const NumberInput = ({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: number) => void;
  value: number;
}) => {
  const theme = useTheme();
  return (
    <input
      aria-label={label}
      min={1}
      onChange={(event) => {
        const next = Number(event.target.value);
        if (Number.isFinite(next) && next > 0) {
          onChange(Math.round(next));
        }
      }}
      style={{ ...inputStyle(theme), width: 72 }}
      type="number"
      value={value}
    />
  );
};
