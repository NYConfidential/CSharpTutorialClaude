import {
    baseRestored,
    baseSaved,
    changesApplied,
    contentWidthChanged,
    effectiveScale,
    effectiveWidth,
    factoryFontLayers,
    type FontSettingsState,
    headerWeightChanged,
    initialFontSettings,
    sameLayers,
    scaleChanged,
    systemFollowed,
} from "../../src/features/settings/fontSettingsSlice";
import fontSettingsReducer from "../../src/features/settings/fontSettingsSlice";
import type { UnknownAction } from "@reduxjs/toolkit";
import { describe, expect, it } from "vitest";

const run = (...actions: UnknownAction[]): FontSettingsState => actions.reduce(fontSettingsReducer, initialFontSettings);

describe("Set as default", () => {
    it("keeps the header weight, which starts at bold", () => {
        expect(initialFontSettings.current.headerWeight).toBe(700);

        const state = run(headerWeightChanged(500), baseSaved("content"), headerWeightChanged(800), baseRestored());

        expect(state.current.headerWeight).toBe(500);
    });

    it("shows the saved size as 100% and keeps the look", () => {
        const state = run(scaleChanged({ scope: "app", value: 90 }), baseSaved("app"));

        expect(state.current.app.scale).toBe(100);
        expect(effectiveScale(state.current, "app")).toBe(90);
        expect(effectiveScale(state.defaults, "menu")).toBe(90);
        expect(sameLayers(state.current, state.applied)).toBe(true);
    });

    it("is where Reset to defaults goes back to", () => {
        const state = run(
            contentWidthChanged(80),
            baseSaved("content"),
            contentWidthChanged(150),
            changesApplied(),
            baseRestored(),
        );

        expect(state.current.contentWidth).toBe(100);
        expect(effectiveWidth(state.current)).toBe(80);
    });

    it("saves only the tab it is used on", () => {
        const state = run(contentWidthChanged(80), scaleChanged({ scope: "menu", value: 130 }), baseSaved("menu"));

        expect(effectiveScale(state.defaults, "menu")).toBe(130);
        expect(state.current.menu.scale).toBe(100);
        expect(state.defaults.contentWidth).toBe(factoryFontLayers.contentWidth);
    });

    it("takes the device's size as the default with Follow system, waiting for Apply", () => {
        const state = run(systemFollowed(125));

        expect(effectiveScale(state.current, "app")).toBe(125);
        expect(state.current.app.scale).toBe(100);
        expect(sameLayers(state.current, state.applied)).toBe(false);
    });
});
