import { createRoot } from 'react-dom/client';
import { loadWords } from './i18n';
import './styles.css';

// as frases do idioma vêm antes de tudo: as listas do guia já nascem traduzidas
await loadWords();
const { start } = await import('./start');
const { App } = await import('./App');
await start();
createRoot(document.getElementById('root')!).render(<App />);
