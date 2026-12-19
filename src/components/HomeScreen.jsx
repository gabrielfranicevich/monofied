import { Play, Users, Sparkles, Wifi, ShieldCheck } from './Icons';

const HomeScreen = ({ setScreen }) => (
  <main className="home-screen">
    <header className="home-topline">
      <a className="wordmark" href="/" onClick={(event) => event.preventDefault()}>
        <span className="wordmark-mark">m.</span>
        <span>juego de palabras</span>
      </a>
      <span className="edition-label"><span className="status-dot" /> JUEGO SOCIAL · 3+ JUGADORES</span>
    </header>

    <section className="hero-layout">
      <div className="hero-copy">
        <p className="eyebrow"><Sparkles size={15} /> UN JUEGO DE PISTAS Y ENGAÑOS</p>
        <h1>¿Quién es<br /><span>el mono?</span></h1>
        <p className="hero-description">
          Todos conocen la palabra secreta. Bueno, casi todos.
          Descubrí quién está improvisando antes de que sea demasiado tarde.
        </p>
        <div className="hero-actions">
          <button
            onClick={() => {
              setScreen('setup');
              window.history.pushState(null, '', '/offline');
            }}
            className="action-button action-primary"
          >
            <Play size={19} fill="currentColor" /> Jugar en persona
          </button>
          <button
            onClick={() => {
              setScreen('online_lobby');
              window.history.pushState(null, '', '/online');
            }}
            className="action-button action-secondary"
          >
            <Users size={19} /> Jugar online
          </button>
        </div>
        <div className="trust-row">
          <span><ShieldCheck size={15} /> Sin registro</span>
          <span><Wifi size={15} /> Salas privadas</span>
          <span><Users size={15} /> Desde 3 jugadores</span>
        </div>
      </div>

      <div className="hero-art" aria-label="Ilustración de un mono">
        <div className="art-orbit orbit-one" />
        <div className="art-orbit orbit-two" />
        <div className="art-sun" />
        <div className="art-card card-back"><span>?</span><i>PALABRA<br />SECRETA</i></div>
        <div className="art-card card-front"><span>MONO</span><strong>?</strong><small>¿QUIÉN MIENTE?</small></div>
        <div className="monkey-figure">🐒</div>
        <span className="art-caption caption-top">NO DIGAS DEMASIADO</span>
        <span className="art-caption caption-bottom">LEÉ ENTRE LÍNEAS ↗</span>
      </div>
    </section>

    <section className="how-strip">
      <div className="how-intro">
        <span className="eyebrow">LA DINÁMICA</span>
        <h2>Simple de aprender.<br />Difícil de engañar.</h2>
      </div>
      <div className="how-step">
        <span className="step-number">01</span>
        <div><strong>Recibí tu palabra</strong><p>Los civiles la conocen. El mono, no.</p></div>
      </div>
      <div className="how-step">
        <span className="step-number">02</span>
        <div><strong>Soltá una pista</strong><p>Una palabra puede salvarte o delatarte.</p></div>
      </div>
      <div className="how-step">
        <span className="step-number">03</span>
        <div><strong>Encontrá al mono</strong><p>Voten, descubran y defendé tu coartada.</p></div>
      </div>
    </section>

    <footer className="home-footer">
      <span>MONO <span className="footer-dot">●</span> UN JUEGO PARA JUNTARSE</span>
      <span>HECHO PARA JUGAR, NO PARA MIRAR.</span>
    </footer>
  </main>
);

export default HomeScreen;
