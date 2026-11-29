/** Shown while a page's content loads. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="visually-hidden">Loading…</span>
      <div className="ph">
        <div className="wrap">
          <div className="skel" style={{ height: "1rem", width: "8rem" }} />
          <div className="skel" style={{ height: "2.4rem", width: "min(28rem, 80%)", marginTop: ".8rem" }} />
        </div>
      </div>
      <section className="blk">
        <div className="wrap grid">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skel" style={{ height: "16rem" }} />
          ))}
        </div>
      </section>
    </div>
  );
}
