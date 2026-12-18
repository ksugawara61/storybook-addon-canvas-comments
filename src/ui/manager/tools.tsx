/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import { CommentAddIcon, EyeCloseIcon, EyeIcon } from "@storybook/icons";
import React from "react";
import { ToggleButton } from "storybook/internal/components";
import { useGlobals } from "storybook/manager-api";
import { COMMENTS_VISIBLE_PARAM_KEY, PARAM_KEY } from "../../domain/shared/constants.ts";

export const Tool = () => {
  const [globals, updateGlobals] = useGlobals();
  const active = globals[PARAM_KEY] === true;

  return (
    <ToggleButton
      ariaLabel="UI feedback"
      onClick={() => updateGlobals({ [PARAM_KEY]: !active })}
      pressed={active}
      title="UI feedback"
    >
      <CommentAddIcon />
    </ToggleButton>
  );
};

export const OverlayTool = () => {
  const [globals, updateGlobals] = useGlobals();
  const active = globals[COMMENTS_VISIBLE_PARAM_KEY] !== false;

  return (
    <ToggleButton
      ariaLabel="Show UI feedback pins"
      onClick={() => updateGlobals({ [COMMENTS_VISIBLE_PARAM_KEY]: !active })}
      pressed={active}
      title="Show UI feedback pins"
    >
      {active ? <EyeIcon /> : <EyeCloseIcon />}
    </ToggleButton>
  );
};
