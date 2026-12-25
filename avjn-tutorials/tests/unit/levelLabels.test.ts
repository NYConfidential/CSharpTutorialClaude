import { levelLabel, levelPath, levelPathTitle } from "../../src/features/curriculum/levelLabels";
import { describe, expect, it } from "vitest";

describe("level labels", () => {
    it.each([
        ["2", "M2"],
        ["2.1", "L1"],
        ["2.1.3", "T3"],
        ["2.1.3.1", "S1"],
        ["2.1.3.1.2", "Ss1.2"],
        ["13.5.2.3.1", "Ss3.1"],
    ])("%s is labelled %s", (id, label) => {
        expect(levelLabel(id)).toBe(label);
    });

    it("writes a full path with dots, Ss carrying its own number only", () => {
        expect(levelPath("2.1.3.1.2")).toBe("M2.L1.T3.S1.Ss2");
    });

    it("spells the path in words", () => {
        expect(levelPathTitle("13.5.2")).toBe("Module 13 › Lesson 5 › Topic 2");
    });

    it("labels quiz and interview items Q and IQ", () => {
        expect(levelLabel("2.1.3.quizzes")).toBe("Q");
        expect(levelLabel("2.1.3.interview")).toBe("IQ");
    });
});
