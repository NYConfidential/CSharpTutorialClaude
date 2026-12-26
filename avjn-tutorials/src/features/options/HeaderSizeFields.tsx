import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import type { ContentLevel } from "../../types/lesson";
import { LEVEL_NAMES, LEVEL_PREFIXES } from "../curriculum/levelLabels";
import { findFont, resolveWeight, WEIGHT_NAMES, WEIGHT_STEPS } from "../settings/fonts";
import {
    CONTENT_LEVELS,
    effectiveHeaderSize,
    effectiveScale,
    FACTORY_HEADING_SCALE,
    fontsFor,
    headerScaleChanged,
    headerWeightChanged,
    HEADING_SCALE_MAX,
    HEADING_SCALE_MIN,
    HEADING_SCALE_STEP,
    resolveGroup,
} from "../settings/fontSettingsSlice";
import { Description } from "./Description";
import { type CSSProperties, useId } from "react";

/**
 * The headers on the lesson pages: a size for each level and one weight for all, apart from the text size; they keep the text's font.
 * Each level's size also sizes that level's badges in the contents menu. The Menu and Contents tabs both have them; Reset to defaults on the Application tab sets them back to 100%.
 */
export function HeaderSizeFields() {
    const scales = useAppSelector((state) => state.fontSettings.current.headerSizes);
    const custom = CONTENT_LEVELS.some((level) => scales[level] !== FACTORY_HEADING_SCALE);

    return (
        <Tag name="HeaderSizeFields">
            <div className="field header-size-group" role="group" aria-label="Header font size">
                <div className="field-label-row">
                    <span>Header font size</span>
                    {custom && <span className="field-source custom">Custom</span>}
                </div>
                {CONTENT_LEVELS.map((level, index) => (
                    <HeaderSizeRow key={level} level={level} depth={index + 1} />
                ))}
                <HeaderWeightField />
                <Description name="About header sizes">
                    <p className="field-note">
                        The headers on the lesson pages, and the contents menu&rsquo;s badges at the same level, without changing
                        the text. The headers keep the same font, and grow and shrink with the Application font size, not the
                        content&rsquo;s.
                    </p>
                </Description>
            </div>
        </Tag>
    );
}

/** One weight for the headers of all five levels; the samples above show it. */
function HeaderWeightField() {
    const dispatch = useAppDispatch();
    const weight = useAppSelector((state) => state.fontSettings.current.headerWeight);
    const usual = useAppSelector((state) => state.fontSettings.current.base.headerWeight);
    const id = useId();

    return (
        <Tag name="HeaderWeightField">
            <div>
                <div className="field-label-row">
                    <label htmlFor={id}>Header weight</label>
                    {weight !== usual && <span className="field-source custom">Custom</span>}
                </div>
                <select id={id} value={weight} onChange={(e) => dispatch(headerWeightChanged(Number(e.target.value)))}>
                    {WEIGHT_STEPS.map((step) => (
                        <option key={step} value={step}>
                            {WEIGHT_NAMES[step]}
                        </option>
                    ))}
                </select>
            </div>
        </Tag>
    );
}

function HeaderSizeRow({ level, depth }: { level: ContentLevel; depth: number }) {
    const dispatch = useAppDispatch();
    const layers = useAppSelector((state) => state.fontSettings.current);
    const content = resolveGroup(layers, "content");
    const font = findFont(fontsFor("content"), content.font);
    const scale = layers.headerSizes[level];
    const id = useId();
    const name = LEVEL_NAMES[level].toLowerCase();
    const set = (value: number) => dispatch(headerScaleChanged({ level, value }));

    const weight = resolveWeight(font, layers.headerWeight);

    const sample: CSSProperties = {
        fontFamily: font.stack,
        fontWeight: weight.weight,
        WebkitTextStrokeWidth: weight.stroke,
        fontSize: `calc(18px * ${effectiveScale(layers, "app") / 100} * ${effectiveHeaderSize(layers, level) / 100})`,
    };

    return (
        <Tag name="HeaderSizeRow">
            <div className="header-size-row">
                <div className="header-size-sample">
                    <span className="level-label" data-level={depth} aria-hidden="true">
                        {level === "subsection" ? "Ss1.1" : LEVEL_PREFIXES[depth - 1]}
                    </span>
                    <div className="heading-sample" style={sample}>
                        {LEVEL_NAMES[level]} header
                    </div>
                </div>
                <div className="size-control">
                    <button
                        type="button"
                        aria-label={`Smaller ${name} headers`}
                        disabled={scale <= HEADING_SCALE_MIN}
                        onClick={() => set(scale - HEADING_SCALE_STEP)}
                    >
                        <span aria-hidden="true">A{"\u2212"}</span>
                    </button>
                    <input
                        id={id}
                        type="range"
                        aria-label={`${LEVEL_NAMES[level]} header font size`}
                        min={HEADING_SCALE_MIN}
                        max={HEADING_SCALE_MAX}
                        step={HEADING_SCALE_STEP}
                        value={scale}
                        aria-valuetext={`${scale}%`}
                        onChange={(e) => set(Number(e.target.value))}
                    />
                    <button
                        type="button"
                        aria-label={`Larger ${name} headers`}
                        disabled={scale >= HEADING_SCALE_MAX}
                        onClick={() => set(scale + HEADING_SCALE_STEP)}
                    >
                        <span aria-hidden="true">A+</span>
                    </button>
                    <output htmlFor={id}>{scale}%</output>
                </div>
            </div>
        </Tag>
    );
}
