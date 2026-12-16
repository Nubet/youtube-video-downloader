import { useState } from "react";
import { createRoot } from "react-dom/client";
import { choices } from "../domain/downloads";
import type { VideoMetadata } from "../domain/video";
import { send } from "../messaging/runtime";
import { ProgressApp } from "../progress/ProgressApp";
import "../ui/style.css";

function Popup({ movie, tab, error }: { movie?: VideoMetadata; tab?: number; error?: string }) {
  const [problem, setProblem] = useState(error);
  return (
    <>
      <h1>{movie?.title ?? "YouTube Video Downloader"}</h1>
      {problem && <p role="alert">{problem}</p>}
      {movie && (
        <section>
          {[...choices(movie)].map(([key, item]) => (
            <button
              type="button"
              key={key}
              onClick={() =>
                send("pick", { id: movie.id, choice: key, picker: false }, tab).catch((error) =>
                  setProblem(String(error)),
                )
              }
            >
              {item.label}
            </button>
          ))}
        </section>
      )}
      <ProgressApp />
      <footer>
        <button type="button" onClick={() => browser.runtime.openOptionsPage()}>
          Ustawienia
        </button>
      </footer>
    </>
  );
}
const root = createRoot(document.querySelector("main") ?? document.body);
root.render(<Popup />);
async function open() {
  const [tab] = await browser.tabs.query({ currentWindow: true, active: true });
  if (tab?.id === undefined) throw Error("Brak aktywnej karty");
  const movie = await send("inspect", null, tab.id);
  root.render(<Popup key={movie.id} movie={movie} tab={tab.id} />);
}
open().catch((error) =>
  root.render(<Popup key="error" error={`Otwórz film YouTube. ${String(error)}`} />),
);
