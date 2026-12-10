import Game from './components/Game';

export default function App() {
  return (
    <div style={{ background: '#0b0b12', minHeight: '100vh', color: '#fff', fontFamily: 'system-ui' }}>
      <h1 style={{ textAlign: 'center', paddingTop: 20 }}>Coin Dash</h1>
      <Game />
      <p style={{ textAlign: 'center', opacity: 0.6 }}>
        Arrows or WASD to move · grab coins · dodge the red
      </p>
    </div>
  );
}
