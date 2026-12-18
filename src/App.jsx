import { useRef, useState } from "react";

function Draggable({ children, className = "", label }) {
  const ref = useRef(null);
  const start = useRef({ x: 0, y: 0, dx: 0, dy: 0 });
  const [dragging, setDragging] = useState(false);

  function down(e) {
    if (e.button !== undefined && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = {
      x: e.clientX, y: e.clientY,
      dx: Number(ref.current?.dataset.dx || 0),
      dy: Number(ref.current?.dataset.dy || 0),
    };
    setDragging(true);
  }

  function move(e) {
    if (!dragging || !ref.current) return;
    const dx = Math.max(-170, Math.min(170, start.current.dx + e.clientX - start.current.x));
    const dy = Math.max(-135, Math.min(135, start.current.dy + e.clientY - start.current.y));
    ref.current.dataset.dx = dx;
    ref.current.dataset.dy = dy;
    ref.current.style.setProperty("--x", dx + "px");
    ref.current.style.setProperty("--y", dy + "px");
    ref.current.style.setProperty("--tilt", (dx * 0.07) + "deg");
  }

  function release() {
    setDragging(false);
    if (!ref.current) return;
    ref.current.dataset.dx = "0";
    ref.current.dataset.dy = "0";
    ref.current.style.setProperty("--x", "0px");
    ref.current.style.setProperty("--y", "0px");
    ref.current.style.setProperty("--tilt", "0deg");
  }

  return (
    <div
      ref={ref}
      className={`draggable ${className} ${dragging ? "is-dragging" : ""}`}
      role="button"
      tabIndex={0}
      aria-label={label || "Drag this decorative object"}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          ref.current?.classList.toggle("keyboard-wiggle");
        }
      }}
    >
      {children}
    </div>
  );
}

const services = [
  ["01", "Brand identity", "Visual direction, logo systems, colour and typography."],
  ["02", "Social content", "Posts, stories and content systems with a point of view."],
  ["03", "Creative campaigns", "Launches, promotions and ideas that bring people in."],
  ["04", "Digital presence", "Websites and digital experiences that feel like your brand."],
];

function App() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <main id="top">
      <nav className="nav">
        <a className="wordmark" href="#top">FORMAE<span>®</span></a>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>
          {menuOpen ? "CLOSE −" : "MENU +"}
        </button>
        <div className={`nav-links ${menuOpen ? "open" : ""}`}>
          <a href="#work" onClick={() => setMenuOpen(false)}>WORK</a>
          <a href="#services" onClick={() => setMenuOpen(false)}>SERVICES</a>
          <a href="#studio" onClick={() => setMenuOpen(false)}>STUDIO</a>
        </div>
        <a className="nav-contact" href="#contact">LET'S TALK <span>↗</span></a>
      </nav>

      <section className="hero">
        <div className="hero-frame">
          <div className="hero-topline"><span>INDEPENDENT CREATIVE STUDIO</span><span>EST. 2026 · EVERYWHERE</span></div>
          <div className="hero-copy">
            <p className="eyebrow">GOOD IDEAS DESERVE GOOD DESIGN.</p>
            <h1>FORMAE<span>®</span></h1>
            <p className="hero-subtitle">An independent creative studio making<br className="desktop-only" /> brands feel impossible to ignore.</p>
          </div>

          <Draggable className="object-orb" label="Drag the sculptural stone orb">
            <div className="orb-shape"><i /></div>
          </Draggable>
          <Draggable className="object-ribbon" label="Drag the folded sculptural ribbon">
            <div className="ribbon-shape"><span>F</span></div>
          </Draggable>
          <Draggable className="object-cube" label="Drag the soft sculptural cube">
            <div className="cube-shape"><span>FORM<br />FOLLOWS<br />FEELING.</span></div>
          </Draggable>
          <Draggable className="object-ring" label="Drag the metallic ring">
            <div className="ring-shape"><span>IDEAS IN MOTION</span></div>
          </Draggable>
          <Draggable className="object-pebble" label="Drag the small floating pebble">
            <div className="pebble-shape" />
          </Draggable>

          <div className="hero-bottom">
            <span>STRATEGY / IDENTITY / DIGITAL</span>
            <span className="drag-hint">↔ &nbsp; GRAB. PULL. LET GO.</span>
            <a href="#studio">SCROLL TO EXPLORE <b>↓</b></a>
          </div>
          <span className="edge-label edge-left">CREATIVE WITH INTENTION</span>
          <span className="edge-label edge-right">MADE TO MAKE AN IMPRESSION</span>
        </div>
      </section>

      <section className="manifesto section-pad" id="studio">
        <p className="section-label">01 / THE STUDIO</p>
        <h2>Not just<br /><em>something</em><br />to look at.</h2>
        <p className="manifesto-copy">We bring ideas into focus through thoughtful design, distinctive identities and digital experiences with a point of view. Clear thinking. Considered details. Creative that does its job — and looks good doing it.</p>
      </section>

      <section className="work section-pad" id="work">
        <div className="section-heading"><p className="section-label">02 / SELECTED WORK</p><p>CONCEPTS & CREATIVE STUDIES · 2026</p></div>
        <div className="work-grid">
          <article className="work-card sable-card">
            <div className="sable-art"><span>SABLE<sup>®</sup></span><i>THE ART OF SLOW LIVING</i></div>
            <p className="project-meta">01 — BRAND IDENTITY / CONCEPT</p>
            <h3>A softer kind<br />of everyday.</h3>
          </article>
          <article className="work-card form-card">
            <div className="form-art"><span>F</span><i>FORM<br />STUDY Nº 01</i><b>FORM FOLLOWS FEELING</b></div>
            <p className="project-meta">02 — ART DIRECTION / EXPERIMENT</p>
            <h3>Shape a feeling.</h3>
          </article>
        </div>
        <p className="work-note">Selected concept work. More projects coming into form.</p>
      </section>

      <section className="services section-pad" id="services">
        <p className="section-label">03 / WHAT WE DO</p>
        <div className="services-content">
          <h2>Thoughtful creative.<br /><em>Made accessible.</em></h2>
          <div className="service-list">
            {services.map(([number, title, description]) => (
              <div className="service-row" key={number}>
                <span>{number}</span><h3>{title}</h3><p>{description}</p><b>↗</b>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="contact section-pad" id="contact">
        <p className="section-label">04 / YOUR TURN</p>
        <h2>Have an idea?<br /><em>Let's give it form.</em></h2>
        <a className="contact-link" href="mailto:hello@formae.studio">START A CONVERSATION <span>↗</span></a>
        <footer>
          <a className="wordmark" href="#top">FORMAE<span>®</span></a>
          <span>IDEAS, MADE VISIBLE.</span>
          <a href="#top">BACK TO TOP ↑</a>
          <small>© FORMAE 2026</small>
        </footer>
      </section>
    </main>
  );
}

export default App;