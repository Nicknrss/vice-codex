import { report, type Kind } from './report';
import { Icon } from './ui';

/** O convite para relatar, no fim de cada página: abre o GitHub com o texto começado. */
export const Tell = ({ title, text, kind, button = 'Relatar para a gente', about, wrong }: { title: string; text: string; kind: Kind; button?: string; about?: Record<string, string | number>; wrong?: string }) => (
  <aside className="tell"><Icon id="send" /><div><h2>{title}</h2><p>{text}</p></div>
    <div className="row"><button className="btn main" onClick={() => report(kind, about)}>{button}</button>{wrong && <button className="btn" onClick={() => report('erro', { onde: wrong })}>Tem algo errado aqui</button>}</div></aside>
);
