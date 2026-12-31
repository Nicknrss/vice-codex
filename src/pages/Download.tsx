import { openLink } from '../api';
import { REPO } from '../report';
import { Section } from '../ui';

const FILE = `${REPO}/releases/latest/download/VIce-Codex-`;
type System = 'windows' | 'linux' | 'mac';
const SYSTEMS: { id: System; name: string; note: string; files: [string, string][] }[] = [
  { id: 'windows', name: 'Windows', note: 'Windows 10 e 11. O instalador não é assinado: se o SmartScreen avisar, toque em "Mais informações" e "Executar assim mesmo".', files: [['Baixar o instalador', 'Windows-setup.exe']] },
  { id: 'linux', name: 'Linux', note: 'O AppImage roda sem instalar: torne o arquivo executável e abra.', files: [['Baixar o AppImage', 'Linux.AppImage'], ['.deb', 'Linux.deb'], ['.rpm', 'Linux.rpm']] },
  { id: 'mac', name: 'Mac', note: 'macOS 12 ou mais novo. O app não é assinado pela Apple: na primeira vez, libere em Ajustes do Sistema, Privacidade e Segurança.', files: [['Baixar para Apple Silicon', 'Mac-Apple.dmg'], ['Para Mac Intel', 'Mac-Intel.dmg']] },
];
const here = (): System => (/android|iphone|ipad/i.test(navigator.userAgent) ? 'windows' : /mac/i.test(navigator.userAgent) ? 'mac' : /linux/i.test(navigator.userAgent) ? 'linux' : 'windows');

/** Só no site: o app para cada sistema, com o do visitante primeiro. */
export function Download() {
  const mine = here();
  return (
    <Section title="Baixe e ligue o seu save" text="O app acha o save do PC sozinho, busca o do Xbox e o do PS5 e atualiza cada vez que você salva no jogo. Só leitura: nada é gravado no save.">
      <div className="split downloads" id="baixar">
        {[...SYSTEMS].sort((a, b) => Number(b.id === mine) - Number(a.id === mine)).map(s => (
          <article key={s.id} className="box"><h3>{s.name}</h3><p>{s.note}</p>
            <div className="row">{s.files.map(([label, file], i) => <button key={file} className={i ? 'link' : `btn${s.id === mine ? ' main' : ''}`} onClick={() => openLink(FILE + file)}>{label}</button>)}</div></article>
        ))}
      </div>
    </Section>
  );
}
