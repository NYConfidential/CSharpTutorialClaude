import { tutorial } from "../../app/tutorials";
import { canSpeak } from "./speech";

/** Whether this subsection gets a Listen button: its module is on trial and the browser can speak. */
export function hasListen(id: string): boolean {
    return canSpeak && (tutorial.listenModules?.includes(id.split(".")[0]) ?? false);
}
