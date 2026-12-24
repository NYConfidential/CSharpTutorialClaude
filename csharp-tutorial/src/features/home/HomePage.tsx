import "./home.css";
import { TUTORIALS, tutorialUrl } from "../../app/tutorials";
import { AppVersion } from "../../components/AppVersion";
import { UpdateBar } from "../../components/UpdateBar";
import { OptionsButton } from "../options/OptionsButton";
import { useApplyFontSettings } from "../settings/useApplyFontSettings";

/** The front page: pick a tutorial. */
export function HomePage() {
    useApplyFontSettings();

    return (
        <div className="app">
            <UpdateBar />
            <header className="app-header home-header">
                <div className="app-brand">
                    <h1>Tutorials</h1>
                    <AppVersion />
                </div>
                <nav className="app-header-links" aria-label="App">
                    <OptionsButton />
                </nav>
            </header>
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
