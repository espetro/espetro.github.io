import { setState } from "./store";

/** STUB: owned by the about package. Content comes from a content file, passed as `html`. */
export default function About({ html }: { html: string }) {
  return (
    <section className="xp-about">
      <button onClick={() => setState({ view: "home" })}>close</button>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </section>
  );
}
