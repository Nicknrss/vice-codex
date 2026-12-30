"""A lista de 100% do jogo, com os números que o próprio save guarda.

O jogo grava, por requisito, quanto por cento da meta já foi cumprido. As metas vêm da gta.wiki
("100% Completion in GTA VI"); a de gangues é 39, como na gta6-hash-database e nos saves conferidos
(a wiki diz 40).
"""

from __future__ import annotations

from dataclasses import dataclass

from .save import TOTAL_PROGRESS, WHOLE_GAME, Save, stats

STORY = 0xAE6E9C22


@dataclass(frozen=True)
class Requirement:
    key: int
    id: str
    group: str
    name: str
    goal: int
    unit: str = ""


R = Requirement
REQUIREMENTS = (
    R(0x9CF7E52D, "optional-tasks", "crime", "Tarefas opcionais", 100),
    R(0x336165A1, "gangs", "crime", "Operações de gangue", 39),
    R(0xFF8E60AB, "banks", "crime", "Assaltos a banco", 22),
    R(0x7AEE1FA5, "vaults", "crime", "Cofres-fortes", 8),
    R(0x394A10CC, "payday", "crime", "Agiotas", 7),
    R(0x03DB1CA3, "smash", "crime", "Smash 'n' Grab", 34),
    R(0x9FD5C77F, "holdups", "crime", "Assaltos a lojas", 50),
    R(0x45D2D4C4, "sold-vehicles", "crime", "Veículos vendidos ao receptador", 200000, "$"),
    R(0x986F9D9B, "sold-drugs", "crime", "Drogas vendidas ao receptador", 100000, "$"),
    R(0x830D57D1, "sold-jewelry", "crime", "Joias vendidas ao receptador", 100000, "$"),
    R(0xF2100F6E, "sold-cash", "crime", "Dinheiro marcado vendido ao receptador", 250000, "$"),
    R(0x66D7B9DD, "flamingos", "explore", "Flamingos de cocaína", 100),
    R(0x09055145, "cards", "explore", "Coleções de cartas", 15),
    R(0x3854E2D1, "waink", "explore", "Leituras do WAiNK", 100),
    R(0xA224761E, "books", "explore", "Revistas, livros e gibis", 30),
    R(0x3C1FF692, "underwater", "explore", "Descobertas submarinas", 33),
    R(0x064B814A, "kenton", "explore", "Conjuntos do Kenton", 5),
    R(0xE07DDDC2, "meditation", "explore", "Pontos de meditação", 15),
    R(0x69ED6ABB, "playlists", "explore", "Playlists únicas", 2),
    R(0x8B41AF94, "styles", "explore", "Estilos", 70),
    R(0x0A1A8FE7, "stunts", "activities", "Acrobacias", 300),
    R(0x57682BAB, "hoops", "activities", "Cestas de basquete", 90),
    R(0xA1A4B648, "challenges", "activities", "Desafios", 70),
    R(0xD70BB3FC, "races", "activities", "Corridas diferentes vencidas", 30),
    R(0x785B43AA, "race-challenges", "activities", "Ouro em desafios de corrida", 10),
    R(0xED95C41D, "drones", "activities", "Provas de drone Top Fun", 42),
    R(0x3568F5FE, "range", "activities", "Ouro no estande de tiro", 42),
    R(0xE92206E3, "arcade", "activities", "Fliperamas jogados", 4),
    R(0xDA956BAB, "pool", "activities", "Adversários de sinuca", 5),
    R(0xEF2D00A2, "golf", "activities", "Campos de minigolfe", 2),
    R(0xA49F352B, "hunting", "activities", "Conjuntos de caça do Bret", 15),
    R(0x7FDAF325, "vehicles", "discover", "Veículos descobertos", 200),
    R(0x7F85CC27, "weapons", "discover", "Armas padrão", 50),
    R(0xE759C3F0, "animals", "discover", "Animais estudados", 100),
)
GROUPS = {"crime": "Crime e dinheiro", "explore": "Exploração", "activities": "Atividades", "discover": "Descobertas"}


def completion(save: Save) -> dict:
    """O guia dos 100%. Requisito que o save não traz sai com percent None: o app não inventa zero."""
    s = stats(save)
    get = lambda key: s.get((TOTAL_PROGRESS, key, WHOLE_GAME))
    items = []
    for r in REQUIREMENTS:
        pct = get(r.key)
        done = None if pct is None else min(r.goal, round(pct * r.goal / 100))
        items.append({"id": r.id, "group": r.group, "name": r.name, "goal": r.goal, "unit": r.unit,
                      "percent": pct, "done": done})
    return {"overall": get(0), "story": get(STORY), "items": items}
