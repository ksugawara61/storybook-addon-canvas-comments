/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import React from "react";
import { useMemo, useState } from "react";
import { useTheme } from "storybook/theming";
import { type ArgField, toArgFields } from "../../domain/board/arg-fields.ts";
import { type ArgValue, encodeArgValue, getArg, setArgRaw } from "../../domain/board/args-param.ts";
import { ArgControl, hintStyle, RawArgsInput } from "./arg-control.tsx";
import { useStoryArgTypes } from "./story-arg-types.ts";
import { inputStyle, type Theme } from "./styles.ts";

// Above this many props, a filter helps find one.
const FILTER_THRESHOLD = 8;

type Props = {
  args: string;
  /** Names the inputs, such as the frame or component name. */
  label: string;
  onChange: (args: string) => void;
  refId?: string;
  storyId: string;
};

/**
 * Edits a story's args with one input per prop, from the story's argTypes.
 * The raw `label:Save;disabled:!true` string stays available for what the inputs do not cover.
 */
export const ArgsEditor = ({
  args,
  label,
  onChange,
  refId = "",
  storyId,
}: Props) => {
  const theme = useTheme();
  const story = useStoryArgTypes(storyId, refId);
  const [filter, setFilter] = useState("");
  const { fields, unsupported } = useMemo(
    () =>
      story
        ? toArgFields(story.argTypes, story.initialArgs)
        : { fields: [], unsupported: [] },
    [story],
  );
  const query = filter.trim().toLowerCase();
  const shown = query
    ? fields.filter((field) => field.name.toLowerCase().includes(query))
    : fields;
  const hasFields = fields.length > 0;

  const raw = (
    <RawArgsInput
      args={args}
      label={`Args for ${label}`}
      onChange={onChange}
      theme={theme}
    />
  );
  if (!hasFields) {
    return (
      <div>
        {raw}
        <p style={hintStyle(theme)}>
          {story
            ? "This story has no props to set from the URL."
            : "Props appear here once the story loads. Until then, type args in Storybook's URL format, such as label:Save;disabled:!true."}
        </p>
      </div>
    );
  }

  return (
    <div>
      {fields.length > FILTER_THRESHOLD ? (
        <input
          aria-label={`Filter props of ${label}`}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter props"
          style={{ ...inputStyle(theme), marginBottom: 6 }}
          type="search"
          value={filter}
        />
      ) : null}
      <div style={{ display: "grid", gap: 6 }}>
        {shown.map((field) => (
          <ArgRow
            args={args}
            field={field}
            key={field.name}
            onChange={onChange}
            owner={label}
            theme={theme}
          />
        ))}
      </div>
      {unsupported.length > 0 ? (
        <p style={hintStyle(theme)}>
          Not settable from the URL: {unsupported.join(", ")}
        </p>
      ) : null}
      <details style={{ marginTop: 6 }}>
        <summary
          style={{ color: theme.textMutedColor, cursor: "pointer", fontSize: 11 }}
        >
          Raw args
        </summary>
        <div style={{ marginTop: 4 }}>{raw}</div>
      </details>
    </div>
  );
};

const ArgRow = ({
  args,
  field,
  onChange,
  owner,
  theme,
}: {
  args: string;
  field: ArgField;
  onChange: (args: string) => void;
  /** The frame or component the arg belongs to, to tell same-named inputs apart. */
  owner: string;
  theme: Theme;
}) => {
  const current = getArg(args, field.name);
  const overridden = current !== undefined;
  const set = (value: ArgValue) => {
    const raw = encodeArgValue(value);
    if (raw !== undefined) {
      onChange(setArgRaw(args, field.name, raw));
    }
  };
  const reset = () => onChange(setArgRaw(args, field.name, undefined));
  const title = [field.typeSummary, field.description]
    .filter(Boolean)
    .join("\n");

  return (
    <div>
      <div
        style={{
          alignItems: "baseline",
          display: "flex",
          gap: 6,
          marginBottom: 2,
        }}
      >
        <span
          style={{
            color: overridden ? theme.color.defaultText : theme.textMutedColor,
            flex: 1,
            fontSize: 11,
            fontWeight: overridden ? 700 : 400,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={title || undefined}
        >
          {field.name}
          {field.required ? <span style={{ color: "#dc2626" }}> *</span> : null}
          {field.typeSummary ? (
            <span style={{ color: theme.textMutedColor, fontWeight: 400 }}>
              {" "}
              {field.typeSummary}
            </span>
          ) : null}
        </span>
        {overridden ? (
          <button
            aria-label={`Reset ${field.name} of ${owner}`}
            onClick={reset}
            style={{
              background: "transparent",
              border: 0,
              color: theme.color.secondary,
              cursor: "pointer",
              fontSize: 11,
              padding: 0,
            }}
            title="Use the story's value"
            type="button"
          >
            Reset
          </button>
        ) : null}
      </div>
      <ArgControl
        current={current?.value}
        field={field}
        name={`${field.name} of ${owner}`}
        overridden={overridden}
        set={set}
        theme={theme}
      />
      {field.description ? (
        <div
          style={{
            color: theme.textMutedColor,
            fontSize: 10,
            marginTop: 2,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={field.description}
        >
          {field.description}
        </div>
      ) : null}
    </div>
  );
};
