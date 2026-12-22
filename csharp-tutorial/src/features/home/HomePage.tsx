import "./home.css";
import { TUTORIALS, tutorialUrl } from "../../app/tutorials";
import { AppVersion } from "../../components/AppVersion";
import { OptionsDialog } from "../options/OptionsDialog";
import { useApplyFontSettings } from "../settings/useApplyFontSettings";
import { useState } from "react";

/** The front page: pick a tutorial. */
export function HomePage() {
    const [optionsOpen, setOptionsOpen] = useState(false);

    useApplyFontSettings();

    return (
        <div className="app">
            <header className="app-header home-header">
                <div className="app-brand">
                    <h1>Tutorials</h1>
                    <AppVersion />
                </div>
                <nav className="app-header-links" aria-label="App">
                    <button type="button" className="link-button" aria-haspopup="dialog" onClick={() => setOptionsOpen(true)}>
                        Options
                    </button>
                </nav>
            </header>
            <OptionsDialog open={optionsOpen} onClose={() => setOptionsOpen(false)} />
            <main className="home">
                <h2>Choose a tutorial</h2>
                <ul className="tutorial-list">
                    {TUTORIALS.map(({ id, title, description }) => (
                        <li key={id}>
                            <a className="tutorial-card" href={tutorialUrl(id)}>
                                <span className="tutorial-card-title">{title}</span>
                                <span className="tutorial-card-text">{description}</span>
                            </a>
                        </li>
                    ))}
                </ul>
            </main>
        </div>
    );
}
