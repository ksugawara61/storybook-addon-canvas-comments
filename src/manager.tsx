/**
 * The manager provides `react` as a global but not `react/jsx-runtime`.
 * With the automatic runtime, the project's own jsx-runtime would be bundled,
 * and it breaks when its React major differs from the manager's (React 19 vs. 18).
 */
/** @jsxRuntime classic */
import React from "react";
import { AddonPanel } from "storybook/internal/components";
import { addons, types } from "storybook/manager-api";
import { ADDON_ID, OVERLAY_TOOL_ID, PANEL_ID, TOOL_ID } from "./domain/shared/constants.ts";
import { Panel } from "./ui/manager/panel.tsx";
import { OverlayTool, Tool } from "./ui/manager/tools.tsx";

addons.register(ADDON_ID, () => {
  addons.add(TOOL_ID, {
    match: ({ viewMode }) => viewMode === "story",
    render: Tool,
    title: "UI Feedback",
    type: types.TOOL,
  });

  addons.add(OVERLAY_TOOL_ID, {
    match: ({ viewMode }) => viewMode === "story",
    render: OverlayTool,
    title: "UI Feedback Pins",
    type: types.TOOL,
  });

  addons.add(PANEL_ID, {
    render: ({ active }) => (
      <AddonPanel active={Boolean(active)}>
        <Panel />
      </AddonPanel>
    ),
    title: "UI Feedback",
    type: types.PANEL,
  });
});
