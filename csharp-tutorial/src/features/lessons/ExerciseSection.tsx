import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { tutorial } from "../../app/tutorials";
import type { Exercise } from "../../types/lesson";
import { exerciseShown } from "../progress/progressSlice";
import { CodeFullScreen } from "./CodeFullScreen";
import { CodeBody, CodePanel } from "./CodePanel";
import { FullScreenButton } from "./FullScreenButton";
import { useFullScreen } from "./useFullScreen";
import { useShownCode } from "./useShownCode";

interface Props {
    /** The subsection's ID, which the reader's Show choice is saved under. */
    id: string;
    exercise: Exercise;
}

/**
 * A subsection's exercise. Its heading has a Show box, which starts as Options > Application says, and a full-screen
 * button, which shows the description and the starter code whether or not they are shown on the page.
 */
export function ExerciseSection({ id, exercise }: Props) {
    const dispatch = useAppDispatch();
    const showAll = useAppSelector((state) => state.fontSettings.current.showExercises);
    const revision = useAppSelector((state) => state.fontSettings.current.exercisesRevision);
    const choice = useAppSelector((state) => state.progress.exerciseChoices[id]);
    const fullScreenButton = useAppSelector((state) => state.fontSettings.current.codeFullScreen);
    const { open, opener, show: openFullScreen, dismiss } = useFullScreen();
    const show = choice?.revision === revision ? choice.show : showAll;
    const starter = { title: "", language: tutorial.codeLanguage, code: exercise.starterCode };

    return (
        <section className="exercise">
            <div className="exercise-header">
                <h5>Exercise</h5>
                <label className="exercise-show">
                    <input
                        type="checkbox"
                        checked={show}
                        onChange={(e) => dispatch(exerciseShown({ id, show: e.target.checked, revision }))}
                    />
                    Show
                </label>
                {fullScreenButton && <FullScreenButton label="exercise" opener={opener} onClick={openFullScreen} />}
            </div>
            {show && (
                <>
                    <p>{exercise.prompt}</p>
                    {exercise.starterCode && <CodePanel label="Exercise starter" example={starter} noFullScreen />}
                </>
            )}
            {open && (
                <CodeFullScreen label="Exercise" opener={opener} onDismiss={dismiss}>
                    <p className="exercise-full-prompt">{exercise.prompt}</p>
                    {exercise.starterCode && <StarterCode example={starter} />}
                </CodeFullScreen>
            )}
        </section>
    );
}

function StarterCode({ example: given }: { example: Parameters<typeof useShownCode>[0] }) {
    const { example, html, guide } = useShownCode(given);
    return <CodeBody example={example} html={html} guide={guide} />;
}
