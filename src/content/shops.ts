/** Oficinas e lojas de armas: o que cada uma tem de próprio. Fatos conferidos em IGGM, Gfinity, playday.one e gta.wiki. */
export type ShopId = 'wasteland' | 'willies' | 'capri' | 'whisler' | 'coastal' | 'euroform' | 'vinyl' | 'auto' | 'rideout' | 'lowballers' | 'speedshop' | 'dirt' | 'fury' | 'ledford';
export interface Shop { name: string; area: string; focus: string; at: string; ultimate?: true; bikes?: true }
export const SHOPS: Record<ShopId, Shop> = {
  coastal: { name: 'Coastal Auto Care', area: 'Key Lento', focus: 'Carros retrô', at: 'vehicle-mod-shop-006' },
  auto: { name: 'Vice Auto Customs', area: 'Balsero', focus: 'Tuners e drift', at: 'vehicle-mod-shop-009' },
  euroform: { name: 'Euroform Automotive', area: 'Little Cuba', focus: 'Carros de luxo', at: 'vehicle-mod-shop-005' },
  vinyl: { name: 'Vice Vinyl', area: 'Stockyard', focus: 'Envelopamento e pintura', at: 'vehicle-mod-shop-011' },
  lowballers: { name: 'Lowballers Customs', area: 'Salton', focus: 'Lowriders', at: 'vehicle-mod-shop-010' },
  speedshop: { name: 'Stockyard Speedshop', area: 'Stockyard', focus: 'Hot rods', at: 'vehicle-mod-shop-012' },
  capri: { name: 'Capri Classic', area: 'Capri', focus: 'Muscle cars', at: 'vehicle-mod-shop-007' },
  whisler: { name: 'Whisler Motorsport', area: 'Port Gellhorn', focus: 'Carros de corrida', at: 'vehicle-mod-shop-004' },
  wasteland: { name: 'Wasteland Off-Road', area: 'Port Gellhorn', focus: 'Off-road', at: 'vehicle-mod-shop-014' },
  willies: { name: 'One-Eyed Willie’s', area: 'lago Leonida', focus: 'Off-road e pintura à mão', at: 'vehicle-mod-shop-015', ultimate: true },
  rideout: { name: 'Rideout Customs', area: 'Crosstown', focus: 'Donks', at: 'vehicle-mod-shop-001', ultimate: true },
  dirt: { name: 'Dirt Merchants', area: 'Port Gellhorn', focus: 'Motos de trilha', at: 'vehicle-mod-shop-013', bikes: true },
  fury: { name: 'Two Wheel Fury Motorsports', area: 'Southside', focus: 'Motos esportivas', at: 'vehicle-mod-shop-008', bikes: true },
  ledford: { name: 'Ledford Motorcycle Workshop', area: 'Grayson', focus: 'Choppers e clássicas', at: 'vehicle-mod-shop-016', bikes: true },
};
/** Especialidade, como o WAiNK mostra, e a oficina que vende carroceria e kits para ela. */
export const SPECIALTY: Record<string, [string, ShopId[]]> = {
  retro: ['Retrô', ['coastal']], tuner: ['Tuner', ['auto']], luxury: ['Luxo', ['euroform']], muscle: ['Muscle', ['capri']], race: ['Corrida', ['whisler']], hotrod: ['Hot rod', ['speedshop']],
  lowriders: ['Lowrider', ['lowballers']], donks: ['Donk', ['rideout']], offroad: ['Off-road', ['wasteland', 'willies']], dirtbike: ['Moto de trilha', ['dirt']], sportbike: ['Moto esportiva', ['fury']], chopper: ['Chopper ou clássica', ['ledford']], vinyl: ['Envelopamento e pintura', ['vinyl']],
};

/** As lojas de armas com estoque completo: só elas têm metralhadoras leves e lançadores. */
export const BIG_STORES = ['Woodhatch', 'Big Shots', "Phil's Ammu-Nation", 'Black Eagle', 'Iron & Oak', 'Prestige Firearms'];
export const GUN_STORES: Record<string, string> = {
  "Phil's Ammu-Nation": 'ammu-nation-001', 'Iron & Oak': 'ammu-nation-004', 'Barrage Gun Supply': 'ammu-nation-005', "Chuck's Tackle & Shot": 'ammu-nation-006', 'Guns Aplenty!': 'ammu-nation-007', 'Richardson Hunting Supplies': 'ammu-nation-008', Woodhatch: 'ammu-nation-009', 'Big Shots': 'ammu-nation-010', 'Hamlet Traders': 'ammu-nation-011', 'Tequesta Guns & Ammo': 'ammu-nation-012', 'Vice City Firearms': 'ammu-nation-013', 'Jackson Firearms': 'ammu-nation-015', Quickscope: 'ammu-nation-017', 'Black Eagle': 'ammu-nation-018', "Zenon's Pawn Shop": 'ammu-nation-019', 'Prestige Firearms': 'ammu-nation-021', 'Tactical Outlet Guns': 'ammu-nation-022', 'Gellhorn Outfitters': 'ammu-nation-023', "Biff's Gun Supply": 'ammu-nation-024', 'Rusty Willis Jr. Hunting Supplies': 'ammu-nation-025', 'Vice City Gun & Pawn': 'ammu-nation-003',
};
