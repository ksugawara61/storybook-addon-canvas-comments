/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import React from "react";
import { useTheme } from "storybook/theming";
import type { BoardFrame } from "../../domain/board/board-schema.ts";
import { updateFrame } from "../../domain/board/board-state.ts";
import { FRAME_SIZE_PRESETS } from "../../domain/board/frame-size.ts";
import { ArgsEditor } from "./args-editor.tsx";
import { Field, NumberInput, Section } from "./panel-fields.tsx";
import { updateActiveBoard } from "./store.ts";
import { buttonStyle, inputStyle } from "./styles.ts";

const SIZE_PRESETS = [
  FRAME_SIZE_PRESETS.mobile,
  FRAME_SIZE_PRESETS.tablet,
  FRAME_SIZE_PRESETS.desktop,
];

export const FrameInspector = ({ frame }: { frame: BoardFrame }) => {
  const theme = useTheme();
  const patch = (value: Partial<Omit<BoardFrame, "id">>) =>
    updateActiveBoard((board) => updateFrame(board, frame.id, value));

  return (
    <Section title="Frame">
      <Field label="Name">
        <input
          onChange={(event) => patch({ label: event.target.value })}
          style={inputStyle(theme)}
          value={frame.label}
        />
      </Field>
      <Field label="Story">
        <code style={{ wordBreak: "break-all" }}>{frame.storyId}</code>
      </Field>
      <Field as="div" label="Args">
        <ArgsEditor
          args={frame.args}
          label={frame.label}
          onChange={(args) => patch({ args })}
          storyId={frame.storyId}
        />
      </Field>
      <Field label="Size">
        <div style={{ alignItems: "center", display: "flex", gap: 4 }}>
          <NumberInput
            label="Width"
            onChange={(width) => patch({ width })}
            value={frame.width}
          />
          ×
          <NumberInput
            label="Height"
            onChange={(height) => patch({ height })}
            value={frame.height}
          />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
          {SIZE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              onClick={() =>
                patch({ height: preset.height, width: preset.width })
              }
              style={buttonStyle(theme.appBorderColor, theme.color.defaultText)}
              type="button"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </Field>
    </Section>
  );
};
