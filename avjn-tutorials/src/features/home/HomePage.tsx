import "./home.css";
import { TUTORIALS, tutorialUrl } from "../../app/tutorials";
import { AppVersion } from "../../components/AppVersion";
import { Tag } from "../../components/Tag";
import { UpdateBar } from "../../components/UpdateBar";
import { OptionsButton } from "../options/OptionsButton";
import { useApplyFontSettings } from "../settings/useApplyFontSettings";

/** The front page: pick a tutorial. */
export function HomePage() {
    useApplyFontSettings();

    return (
        <Tag name="HomePage">
            <div className="app">
                <UpdateBar />
                <Tag name="Header">
                    <header className="app-header home-header">
                        <div className="app-brand">
                            <h1>AVJN Tutorials</h1>
                            <AppVersion />
                        </div>
                        <nav className="app-header-links" aria-label="App">
                            <OptionsButton />
                        </nav>
                    </header>
                </Tag>
                <main className="home">
                    <h2>Choose a tutorial</h2>
                    <ul className="tutorial-list">
                        {TUTORIALS.map(({ id, title, description }) => (
                            <li key={id}>
                                <Tag name="TutorialCard">
                                    <a className="tutorial-card" href={tutorialUrl(id)}>
                                        <span className="tutorial-card-title">{title}</span>
                                        <span className="tutorial-card-text">{description}</span>
                                    </a>
                                </Tag>
                            </li>
                        ))}
                    </ul>
                </main>
            </div>
        </Tag>
    );
}
