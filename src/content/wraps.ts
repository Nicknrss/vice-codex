/** Pinturas de arma: nomes, lojas e preços conferidos em GTA Playbook (dez. de 2026). Os desenhos são nossos, feitos a partir do nome: aproximam, não copiam. */
import type { Paint } from '../paint';

/** Cores de peça. O jogo tem muitas mais; estas cobrem as famílias. */
export const COLORS: Paint[] = ([['preto', 'Preto', '#26262b'], ['grafite', 'Grafite', '#6a6c74'], ['cinza', 'Cinza', '#a7a9ae'], ['branco', 'Branco', '#f4f4f2'], ['areia', 'Areia', '#d8b987'], ['coiote', 'Coiote', '#a27a4c'], ['oliva', 'Verde-oliva', '#7c8450'], ['verde', 'Verde', '#3f9a57'], ['turquesa', 'Turquesa', '#2fc6bd'], ['azul', 'Azul', '#3d7fe0'], ['marinho', 'Azul-marinho', '#3a4a8c'], ['roxo', 'Roxo', '#8a55d6'], ['rosa', 'Rosa', '#ff7ab8'], ['vermelho', 'Vermelho', '#dc3a36'], ['laranja', 'Laranja', '#ff8c3a'], ['amarelo', 'Amarelo', '#ffd33d']] as const).map(([id, name, c]) => ({ id: `cor:${id}`, name, kind: 'solid', c: [c], everywhere: true }));
/** Special Colors: [pintura, preço por peça, onde]. */
export const METALS: [Paint, number, string][] = ([
  ['niquel', 'Nickel Boron', '#cfcbc0', 300, 'qualquer'], ['cromo', 'Chrome', '#f2f5fa', 330, 'qualquer'], ['cobre', 'Copper', '#dd8a5c', 410, 'qualquer'], ['bronze', 'Bronze', '#b98a4a', 455, 'qualquer'], ['latao', 'Brass', '#dcbb55', 500, 'qualquer'],
  ['ouro-fosco', 'Gold Plating (acetinado)', '#e8b53a', 640, 'Woodhatch'], ['ouro', 'Gold Plating (polido)', '#ffcb3f', 680, 'medalhas'],
] as const).map(([id, name, c, price, where]) => [{ id: `metal:${id}`, name, kind: 'metal', c: [c], everywhere: true } as Paint, price, where] as [Paint, number, string]);
METALS.splice(5, 0, [{ id: 'metal:iris', name: 'Iridescent', kind: 'iris', c: ['#7de8ff', '#b28cff', '#ff8fd0', '#ffe08a'], everywhere: true }, 360, 'Iron & Oak']);

export interface Rack { store: string; price: number; names: string[] }
export const RACKS: Rack[] = [
  { store: 'Clássicas', price: 350, names: ['Multitarn Camo', 'Desert Camo'] },
  { store: 'Modernas', price: 375, names: ['Mono Flecktarn', 'Giraffe Print', 'Night Camo', 'Black Woodland Camo', 'Mono Tiger Stripe Camo', 'Mono Dusk Camo'] },
  { store: 'Conta Rockstar', price: 0, names: ['Tropical', 'Transparent Tropical'] },
  { store: "Chuck's Tackle & Shot", price: 425, names: ['Oasis', 'Bottom Feeder', 'Sea Krait', 'Seaweed Camo', 'Marsh Hunter', 'Deepwater Camo'] },
  { store: 'Black Eagle', price: 450, names: ['Chalk Stripes', 'Rugged Geometry', 'Dazzle Me', 'Maze', 'Hexagons', 'Black Dazzle'] },
  { store: 'Quickscope', price: 475, names: ['Sharp Lines', 'Zero Day', 'Cobweb', 'Bullet Proof', 'Transparent Mischief', 'Bang Bang'] },
  { store: 'Gellhorn Outfitters', price: 500, names: ['Sandy Storm', 'Swamp Camo', 'Transparent Camo', 'Gritty Camo', 'Safari Camo', 'Pink Camo'] },
  { store: 'Barrage Gun Supply', price: 525, names: ['Abstract Paint Job', 'Wildwood', 'Back to Basics', 'Classic Urban Camo', 'Classic Jungle Camo', 'Ragged Camo'] },
  { store: 'Tactical Outlet Guns', price: 550, names: ['Blue Hexagon Camo', 'Pink Classic Camo', 'Geometric Camo', 'Pink Topo Map', 'Two-Tone Urban Camo', 'Digital Desert Camo'] },
  { store: 'Tequesta Guns & Ammo', price: 575, names: ['Gold Topo Map', 'Jungle Party', 'Golden Shower', 'Tagged', 'Dragon Skin', 'Elite Force'] },
  { store: "Biff's Gun Supply", price: 600, names: ['Stencil Camo', 'Dune Camo', 'Off-Road', 'Dead Candy Fish', 'Thrillbilly', 'Orange Urban Camo'] },
  { store: 'Griffin Shooting Range', price: 625, names: ['Blood Marks', 'Urban Zebra', 'Triggered', 'Raven', 'Underground Camo', 'Blood Moon'] },
  { store: 'Rodgers Ranch', price: 650, names: ['Veg Patch', 'Caution Tape', 'To Space and Beyond', 'Huntsman', 'Transparent Hacked', 'Infected'] },
  { store: 'Big Shots', price: 675, names: ['Urban Camo', 'Woodland Camo', 'Fashion Camo', 'Muted Fashion Camo', 'Splinter Camo', 'Battle Storm'] },
  { store: 'Guns Aplenty!', price: 700, names: ['Summer Stencil Camo', 'Autumn Stencil Camo', 'Leaf Stencil', 'Midnight Camo', 'Badlands', 'Serpent'] },
  { store: 'Rusty Willis Jr. Hunting Supplies', price: 725, names: ['Midwestern Forest', 'Coniferous Forest', 'Leonida Watersnake', 'Cottonmouth', 'Fallout Forest Camo', 'Game Room'] },
  { store: 'Richardson Hunting Supplies', price: 750, names: ['Disco Cat', 'Electric Cheetah', 'Earned Stripes', 'Midnight City Camo', 'Jungle Fever', 'Wet Dream'] },
  { store: 'Jackson Firearms', price: 775, names: ['Sticky', 'Behind Bars', 'Orca', 'American Frontier', 'We the People', 'Defenders'] },
  { store: 'Vice City Firearms', price: 825, names: ['Spot On', 'Sessanta Nove', 'Prestige', 'Santo Capra', 'Vintage Floral', 'Jaguar'] },
  { store: 'Iron & Oak', price: 850, names: ['Motherland', 'Kaleidoscope', 'Neon Pop', 'Neon Burst', 'Spring Is Coming', 'Restless'] },
  { store: 'Prestige Firearms', price: 900, names: ['Into the Wild', 'Vice City Sunset', 'Narcos', 'Zaza', 'Manatees', 'Ratface'] },
  { store: "Phil's Ammu-Nation", price: 925, names: ['Star Camo', 'Born to Be Free', 'Urban Legend', 'American Angels', 'We Bite Back', 'Protecting Your Rights'] },
];
/** Só as estampas cujo nome diz como elas são. As outras ficam na lista, sem desenho inventado. */
const LOOK: Record<string, [Paint['kind'], ...string[]]> = {
  'Multitarn Camo': ['camo', '#b3a57c', '#6d7a4a', '#7d6443', '#e0d6b4'], 'Desert Camo': ['camo', '#dcc292', '#b58f5c', '#8d6c45'], 'Mono Flecktarn': ['dots', '#9a9c9e', '#2f3033', '#5b5d61', '#c9cbcd'], 'Giraffe Print': ['giraffe', '#f0d79f', '#a8642c'], 'Night Camo': ['camo', '#30354a', '#1b1e2c', '#474f6b'], 'Black Woodland Camo': ['camo', '#4a4b4e', '#1d1e20', '#6d6f73'], 'Mono Tiger Stripe Camo': ['tiger', '#b5b7ba', '#2b2c2f', '#6a6c70'], 'Mono Dusk Camo': ['camo', '#7b7788', '#3b3847', '#a9a5b6'],
  Tropical: ['flowers', '#1c7f78', '#ff7fa8', '#ffd166', '#46d3a5'], 'Seaweed Camo': ['camo', '#2f6b5c', '#184338', '#7fae5c'], 'Deepwater Camo': ['camo', '#1f4e7a', '#0f2b49', '#3f86ad'], 'Sea Krait': ['zebra', '#cfe0ee', '#1d2a44'], 'Chalk Stripes': ['lines', '#33353b', '#e9e9e6'], 'Rugged Geometry': ['splinter', '#8a8c92', '#3b3d44', '#c4c6ca'], 'Dazzle Me': ['zebra', '#f2f2f0', '#26262a'], 'Black Dazzle': ['zebra', '#56585e', '#17181a'], Maze: ['maze', '#e9e6dd', '#2a2b30'], Hexagons: ['hex', '#2a2c31', '#9da0a6', '#74777e'], 'Sharp Lines': ['splinter', '#34363c', '#d3443c', '#8b8e95'], Cobweb: ['web', '#2c2d33', '#e4e6ea'],
  'Sandy Storm': ['waves', '#d9bd8b', '#c19c63', '#ecd8b0'], 'Swamp Camo': ['camo', '#6f7748', '#3d4527', '#8f7c4a'], 'Gritty Camo': ['dots', '#8d8573', '#4b463b', '#bfb69f'], 'Safari Camo': ['camo', '#cbb27c', '#8b7446', '#5f6b3d'], 'Pink Camo': ['camo', '#ff9ccb', '#e0559a', '#ffd3e7'], 'Classic Urban Camo': ['camo', '#a9abae', '#4a4c50', '#d9dbdd'], 'Classic Jungle Camo': ['camo', '#5f8146', '#2f4624', '#8b6b3f'], 'Ragged Camo': ['splinter', '#8c8a66', '#4d4b33', '#b9b58b'],
  'Blue Hexagon Camo': ['hex', '#16263f', '#3f78c4', '#274f8a', '#7fb0e8'], 'Pink Classic Camo': ['camo', '#f39ac0', '#a83c72', '#fbd0e2'], 'Geometric Camo': ['splinter', '#7f8a5c', '#46502f', '#b0b98a'], 'Pink Topo Map': ['topo', '#ff9cc6', '#a81f63'], 'Gold Topo Map': ['topo', '#26241f', '#f0c04a'], 'Two-Tone Urban Camo': ['camo', '#c9cbce', '#5a5d63'], 'Digital Desert Camo': ['digital', '#dcc79b', '#b0905c', '#8a6e45'], 'Dragon Skin': ['scales', '#2c7a57', '#103626', '#48a77c'], 'Dune Camo': ['waves', '#dcb77b', '#b98d4e', '#eed3a2'], 'Orange Urban Camo': ['camo', '#ff9440', '#54565b', '#ffd0a3'], 'Stencil Camo': ['splinter', '#a5a27c', '#5b5a3e'],
  'Blood Marks': ['splat', '#d9d6d0', '#a3161b', '#7c0d12'], 'Urban Zebra': ['zebra', '#c5c7ca', '#3b3d42'], 'Underground Camo': ['camo', '#4c4a52', '#222126', '#76737f'], 'Caution Tape': ['caution', '#ffd21f', '#1d1d1f'], 'Urban Camo': ['camo', '#9fa1a5', '#3a3c40', '#d3d5d8'], 'Woodland Camo': ['camo', '#6c7d45', '#33401f', '#7b5a36', '#1d1d18'], 'Splinter Camo': ['splinter', '#a9ad8c', '#5c6a3c', '#7b4f33'], 'Summer Stencil Camo': ['splinter', '#8fb35c', '#4a6f2b', '#d5dc93'], 'Autumn Stencil Camo': ['splinter', '#c98642', '#7c3f1c', '#e5bd6d'], 'Midnight Camo': ['camo', '#2b3156', '#141831', '#48518a'],
  'Coniferous Forest': ['camo', '#49694c', '#20352a', '#7f9a70'], 'Midwestern Forest': ['camo', '#8f8255', '#4e4a2c', '#b9a673'], 'Leonida Watersnake': ['scales', '#8a6f43', '#3f2d18', '#b9995f'], Cottonmouth: ['scales', '#4b4a41', '#1f1f1a', '#6f6c5c'], 'Fallout Forest Camo': ['camo', '#a3a03e', '#4c5220', '#d9cf5a'], Serpent: ['scales', '#4d8f3b', '#1e3f18', '#83bf55'], 'Electric Cheetah': ['spots', '#35e0d0', '#141428', '#ff4fb0'], 'Earned Stripes': ['tiger', '#f29a38', '#1c1a18'], 'Midnight City Camo': ['city', '#262a48', '#3f467a', '#171a30', '#5f6bb0'],
  'Vintage Floral': ['flowers', '#efe2c8', '#b8495a', '#6f8a5b', '#d39a5c'], Jaguar: ['spots', '#e2a951', '#2a1c12', '#b9762c'], 'Spot On': ['spots', '#e8c894', '#33241a', '#c18a52'], 'Neon Pop': ['splat', '#201a3a', '#ff3fa4', '#3ff0e0', '#ffe14a'], 'Vice City Sunset': ['sunset', '#ff5d9e', '#ff9a56', '#ffd27a', '#7a3f9d'], 'Star Camo': ['stars', '#3c4a78', '#e9ecf4', '#b9373c'],
};
export const WRAPS: Paint[] = RACKS.flatMap(r => r.names).filter(n => LOOK[n]).map(n => ({ id: `estampa:${n}`, name: n, kind: LOOK[n][0], c: LOOK[n].slice(1) as string[] }));
export const rackOf = (name: string) => RACKS.find(r => r.names.includes(name))!;
export const paintOf = (id?: string): Paint | undefined => (id ? COLORS.find(p => p.id === id) ?? METALS.find(m => m[0].id === id)?.[0] ?? WRAPS.find(p => p.id === id) : undefined);
