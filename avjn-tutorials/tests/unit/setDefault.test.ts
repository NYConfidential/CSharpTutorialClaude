import {
    badgeSizeChanged,
    baseRestored,
    baseSaved,
    changesApplied,
    contentWidthChanged,
    effectiveBadgeSize,
    effectiveHeaderSize,
    effectiveRowSpacing,
    effectiveScale,
    effectiveWidth,
    factoryFontLayers,
    type FontSettingsState,
    headerScaleChanged,
    headerWeightChanged,
    initialFontSettings,
    rowSpacingChanged,
    sameLayers,
    scaleChanged,
    systemRestored,
} from "../../src/features/settings/fontSettingsSlice";
import fontSettingsReducer from "../../src/features/settings/fontSettingsSlice";
import type { UnknownAction } from "@reduxjs/toolkit";
import { describe, expect, it } from "vitest";

const run = (...actions: UnknownAction[]): FontSettingsState => actions.reduce(fontSettingsReducer, initialFontSettings);

describe("Set as default", () => {
    it("moves font sizes in steps of 5", () => {
        const state = run(scaleChanged({ scope: "content", value: 85 }), scaleChanged({ scope: "menu", value: 87 }));

        expect(state.current.content.scale).toBe(85);
        expect(state.current.menu.scale).toBe(85);
    });

    it("shows the menu's row spacing as 100% once saved", () => {
        const state = run(rowSpacingChanged(150), baseSaved("menu"));

        expect(state.current.rowSpacing).toBe(100);
        expect(effectiveRowSpacing(state.defaults)).toBe(150);
    });

    it("shows the menu's badge size as 100% once saved", () => {
        const state = run(badgeSizeChanged(70), baseSaved("menu"));

        expect(state.current.badgeSize).toBe(100);
        expect(effectiveBadgeSize(state.defaults)).toBe(70);
    });

    it("saves the header sizes from the Menu tab too", () => {
        const state = run(headerScaleChanged({ level: "module", value: 130 }), baseSaved("menu"));

        expect(state.current.headerSizes.module).toBe(100);
        expect(effectiveHeaderSize(state.defaults, "module")).toBe(130);
    });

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

    it("makes every tab follow Application again, when used there", () => {
        const state = run(
            scaleChanged({ scope: "menu", value: 130 }),
            baseSaved("menu"),
            scaleChanged({ scope: "app", value: 90 }),
            baseSaved("app"),
        );

        for (const layers of [state.current, state.applied, state.defaults]) {
            expect(layers.menu).toEqual({});
            expect(effectiveScale(layers, "menu")).toBe(90);
        }
    });

    it("resets every tab to the device with Reset to system default", () => {
        const state = run(
            scaleChanged({ scope: "menu", value: 130 }),
            contentWidthChanged(80),
            baseSaved("content"),
            systemRestored(125),
        );

        expect(state.current.menu).toEqual({});
        expect(effectiveScale(state.current, "menu")).toBe(125);
        expect(effectiveWidth(state.current)).toBe(100);
        expect(state.defaults.base.contentWidth).toBe(100);
        expect(state.defaults.menu).toEqual({});
    });

    it("saves only the tab it is used on", () => {
        const state = run(contentWidthChanged(80), scaleChanged({ scope: "menu", value: 130 }), baseSaved("menu"));

        expect(effectiveScale(state.defaults, "menu")).toBe(130);
        expect(state.current.menu.scale).toBe(100);
        expect(state.defaults.contentWidth).toBe(factoryFontLayers.contentWidth);
    });

    it("takes the device's size with Reset to system default, saved at once", () => {
        const state = run(systemRestored(125));

        expect(effectiveScale(state.current, "app")).toBe(125);
        expect(state.current.app.scale).toBe(100);
        expect(sameLayers(state.current, state.applied)).toBe(true);
    });
});
