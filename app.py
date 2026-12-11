"""아르카나 사가 : 성역의 수호자 — server backend (Flask + SQLite).

One file, standard library only.  Data lives in DATA_DIR/pad.db.
Every route answers JSON.  The page talks to it through ``api/...``.
"""
import hashlib
import hmac
import json
import math
import os
import random
import re
import secrets
import sqlite3
import uuid
from datetime import datetime, timedelta, timezone

from flask import Flask, abort, jsonify, request, send_from_directory

app = Flask(__name__)

DATA_DIR = os.environ.get("DATA_DIR", ".")
DB_PATH = os.path.join(DATA_DIR, "pad.db")
KST = timezone(timedelta(hours=9))

MAX_PLUS = 4             # 한계돌파 최대 단계
# +4를 초과하는 중복 획득 시 환급 (마법석 + 골드)
DUPE_REFUND = {"R": {"gold": 400}, "SR": {"gold": 1500},
               "SSR": {"gems": 2, "gold": 2000}, "UR": {"gems": 5, "gold": 5000}}
CPA_SEC = 24 * 3600      # 로그인 세션 유지 시간

REGEN_SEC = 180          # 스태미너 1 회복에 3분
SLOT_BASE = 25
SLOT_STEP = 5
SLOT_MAX = 300
GACHA_COST = 5
GACHA10_COST = 45


def now():
    return datetime.now(KST)


def now_iso():
    return now().isoformat(timespec="seconds")


def day_key(d=None):
    return (d or now()).strftime("%Y-%m-%d")


def week_key(d=None):
    y, w, _ = (d or now()).isocalendar()
    return "%04d-W%02d" % (y, w)


# ================================================================ master data
ATTRS = ["fire", "water", "wood", "light", "dark"]
ATTR_KO = {"fire": "불", "water": "물", "wood": "나무", "light": "빛",
           "dark": "어둠", "heart": "회복"}

# 공격자 속성 → 적 속성 배율 (사용자 지정 공식)
AFF = {
    "fire":  {"wood": 2.0, "water": 0.5},
    "water": {"fire": 2.0, "wood": 0.5},
    "wood":  {"water": 2.0, "fire": 0.5},
    "light": {"dark": 2.0, "fire": 1.2, "water": 1.2, "wood": 1.2},
    "dark":  {"light": 2.0, "fire": 1.2, "water": 1.2, "wood": 1.2},
}


def affinity(atk_attr, def_attr):
    if atk_attr == "heart":
        return 1.0
    return AFF.get(atk_attr, {}).get(def_attr, 1.0)


def weakness_of(def_attr):
    """이 적 속성에 2.0배를 넣는 공격 속성 목록."""
    return [a for a in ATTRS if AFF.get(a, {}).get(def_attr) == 2.0]


# ---------------------------------------------------------------- 재화 / 성장
def max_stamina(rank):
    return 30 + 2 * (rank - 1)


def max_cost(rank):
    return 100 + 5 * (rank - 1)


def rank_need(rank):
    return 120 + 80 * (rank - 1)


def level_need(level):
    return 60 + 30 * level


LEVEL_MAX = {"R": 30, "SR": 50, "SSR": 70, "UR": 90}
RAR_ORDER = {"R": 1, "SR": 2, "SSR": 3, "UR": 4}
RAR_FEED = {"R": 1.0, "SR": 2.0, "SSR": 3.4, "UR": 5.0}
SELL_GOLD = {"R": 200, "SR": 800, "SSR": 2500, "UR": 6000}

RAR_BASE = {
    "R":   {"hp": 2800, "atk": 900,  "rec": 320},
    "SR":  {"hp": 3300, "atk": 1200, "rec": 400},
    "SSR": {"hp": 3900, "atk": 1550, "rec": 480},
    "UR":  {"hp": 5000, "atk": 2000, "rec": 620},
}
# 역할별 계수 — 어태커/밸런스/서포트의 공격력·HP·회복력이 뚜렷하게 갈린다
ROLE = {
    "attacker": {"hp": 0.90, "atk": 1.50, "rec": 0.55},
    "balance":  {"hp": 1.00, "atk": 1.00, "rec": 0.95},
    "support":  {"hp": 1.10, "atk": 0.62, "rec": 1.90},
}
ROLE_KO = {"attacker": "어태커", "balance": "밸런스", "support": "서포트"}


# ---------------------------------------------------------------- materials
MAT_KINDS = [
    ("metal",  "메탈 드래곤",     "드래곤 계열 강화 소재", 900),
    ("king",   "킹 메탈 드래곤",  "대량 경험치 강화 소재", 4200),
    ("rune",   "진화 룬",         "진화에 쓰이는 룬", 0),
    ("spirit", "정령석",          "진화에 쓰이는 정령석", 0),
    ("seed",   "드래곤 시드",     "상위 진화 재료", 0),
    ("flower", "드래곤 플라워",   "상위 진화 재료", 0),
]


def build_materials():
    out = []
    for kind, label, desc, exp in MAT_KINDS:
        for a in ATTRS:
            out.append({"id": "%s_%s" % (kind, a), "kind": kind, "attr": a,
                        "name": "%s %s" % (ATTR_KO[a], label), "short": label,
                        "exp": exp, "desc": desc})
    return out


MATERIALS = build_materials()
MAT_BY_ID = {m["id"]: m for m in MATERIALS}


# ---------------------------------------------------------------- units
def L(name, desc, hp=1.0, atkAll=1.0, atkAttr=None, rec=1.0,
      atkCombo=None, atkAttrs=None, moveBonus=0, conds=None):
    """리더스킬.  파티 1번 슬롯에 놓인 유닛의 것만 전투에 적용된다.

    conds 에 조건형 리더스킬 파라미터를 담는다(아래 리더스킬 라이브러리 참고).
    모르는 키는 그대로 실려 클라이언트로 가고, 클라이언트가 읽지 않으면 무시된다.
    """
    d = {"name": name, "desc": desc, "hp": hp, "atkAll": atkAll,
         "atkAttr": atkAttr or {}, "rec": rec, "atkCombo": atkCombo,
         "atkAttrs": atkAttrs, "moveBonus": moveBonus}
    if conds:
        for k, v in conds.items():
            if v is not None:
                d[k] = v
    return d


def S(name, cat, desc, cd, effects):
    """액티브 스킬.  cd는 필요한 드롭 해소 개수(게이지 상한)."""
    return {"name": name, "cat": cat, "desc": desc, "cd": cd, "effects": effects}


# ---------------------------------------------------------------- 리더스킬 라이브러리
#  조건형 리더스킬(콤보·다색·연결·체력·스킬복합)을 오리지널 이름과 설명으로 만든다.
#  설명문은 " · " 로 나뉜 조각의 합이고, 조각마다 js/i18n-rules.js 에 번역 규칙이 있어
#  ko/en/ja/zh 가 자동으로 맞는다.  숫자만 바뀌므로 규칙 하나로 계열 전체가 번역된다.
LS_KO = {"fire": "불", "water": "물", "wood": "나무", "light": "빛",
         "dark": "어둠", "heart": "회복"}

LS_NOUN = {"combo": "연격", "attr_combo": "연격", "link": "수호진",
           "attrs": "공명", "attr_set": "맹세", "attr_set2": "계약",
           "hp_above": "성역", "hp_below": "결의", "stat_skill": "지휘",
           "base_combo": "투지", "combo_shield": "가호", "single": "위세"}


def _f(v):
    return "%.1f" % v


def _others(attr):
    i = ATTRS.index(attr)
    return [ATTRS[(i + k) % 5] for k in range(1, 5)]


def _set3(attr, i):
    o = _others(attr)
    return [attr, o[i % 4], o[(i + 1) % 4]]


def _set2(attr, i):
    o = _others(attr)
    return [attr, o[(i + 1) % 4]]


def _ko_set(attrs):
    return "·".join(LS_KO[a] for a in attrs)


def _ro(attr):
    """받침에 맞는 조사 — 불/물/나무는 '로', 빛/어둠/회복은 '으로'."""
    return "로" if attr in ("fire", "water", "wood") else "으로"


def _ro_of(attrs):
    return _ro(attrs[-1] if isinstance(attrs, (list, tuple)) else attrs)


def _ls_combo(attr, role, rarity, i):
    """콤보 배수형 — 콤보가 늘수록 배율이 올라 상한에서 멈춘다."""
    start, base, step, n = {"R": (3, 1.8, 0.6, 3), "SR": (4, 2.4, 0.8, 3),
                            "SSR": (4, 3.0, 1.2, 4), "UR": (5, 3.6, 1.5, 4)}[rarity]
    top, cap = start + n, round(base + step * n, 2)
    desc = "%d콤보부터 공격력 %s배 · 콤보당 %s배 상승 · %d콤보 이상 %s배" % (
        start, _f(base), _f(step), top, _f(cap))
    return desc, {"conds": {"comboRamp": {"min": start, "base": base,
                                          "step": step, "cap": cap}}}


def _ls_attr_combo(attr, role, rarity, i):
    """동속성 다콤보형 — 같은 속성 드롭을 여러 콤보로 터뜨려야 한다."""
    a = LS_KO[attr]
    m1, m2 = {"R": (2.4, 3.6), "SR": (3.0, 4.6),
              "SSR": (3.8, 6.0), "UR": (4.4, 7.2)}[rarity]
    desc = "%s 드롭 2콤보 이상 시 공격력 %s배 · %s 드롭 3콤보 이상 시 공격력 %s배" % (
        a, _f(m1), a, _f(m2))
    return desc, {"conds": {"attrCombo": {"attr": attr, "tiers": [
        {"min": 2, "mult": m1}, {"min": 3, "mult": m2}]}}}


def _ls_link(attr, role, rarity, i):
    """드롭 연결(갯수) 배수형 — 6개/8개 연결, 또는 자기 속성 5개 + 고정 추가타."""
    if i % 2 == 0:
        s1, m1, s2, m2 = {"R": (5, 2.6, 7, 3.8), "SR": (6, 3.2, 8, 4.8),
                          "SSR": (6, 4.0, 8, 6.0), "UR": (6, 4.6, 8, 6.8)}[rarity]
        desc = ("같은 속성 %d개 이상 연결 시 공격력 %s배 · "
                "같은 속성 %d개 이상 연결 시 공격력 %s배") % (
            s1, _f(m1), s2, _f(m2))
        return desc, {"conds": {"link": {"attr": None, "tiers": [
            {"size": s1, "mult": m1}, {"size": s2, "mult": m2}]}}}
    a = LS_KO[attr]
    m = {"R": 2.6, "SR": 3.2, "SSR": 4.0, "UR": 4.6}[rarity]
    flat = {"R": 1500, "SR": 3000, "SSR": 6000, "UR": 10000}[rarity]
    desc = "%s 드롭 5개 이상 연결 시 공격력 %s배 · 매 턴 고정 데미지 %d" % (a, _f(m), flat)
    return desc, {"conds": {"link": {"attr": attr, "tiers": [
        {"size": 5, "mult": m}]}, "flatAdd": flat}}


def _ls_attrs(attr, role, rarity, i):
    """다색 지정색 배수형 — 한 번에 여러 속성을 공격해야 발동."""
    if rarity in ("R", "SR"):
        m = 2.0 if rarity == "R" else 2.6
        return ("3속성 이상 동시 공격 시 공격력 %s배" % _f(m),
                {"conds": {"atkAttrs": {"min": 3, "mult": m}}})
    if rarity == "SSR":
        return ("4속성(회복 포함) 이상 동시 공격 시 공격력 3.6배",
                {"conds": {"atkAttrs": {"min": 4, "mult": 3.6, "heart": True}}})
    return ("5속성 동시 공격 시 공격력 4.6배 · +1콤보 가산",
            {"conds": {"atkAttrs": {"min": 5, "mult": 4.6}, "comboAdd": 1}})


def _ls_attr_set(attr, role, rarity, i):
    """지정 3속성 동시 공격형 — 자기 속성 + 두 속성을 함께 터뜨린다."""
    s = _set3(attr, i)
    m = {"R": 2.6, "SR": 3.2, "SSR": 4.0, "UR": 4.8}[rarity]
    sh = {"R": 0, "SR": 0, "SSR": 0.25, "UR": 0.3}[rarity]
    desc = "%s 동시 공격 시 공격력 %s배" % (_ko_set(s), _f(m))
    cond = {"attrs": s, "mult": m}
    if sh:
        cond["shield"] = sh
        desc += " · 받는 피해 %d%% 경감" % round(sh * 100)
    return desc, {"conds": {"attrSets": [cond]}}


def _ls_attr_set2(attr, role, rarity, i):
    """지정 2속성 동시 공격형."""
    s = _set2(attr, i)
    m = {"R": 2.2, "SR": 2.8, "SSR": 3.4, "UR": 4.2}[rarity]
    return ("%s 동시 공격 시 공격력 %s배" % (_ko_set(s), _f(m)),
            {"conds": {"attrSets": [{"attrs": s, "mult": m}]}})


def _ls_hp_above(attr, role, rarity, i):
    """체력 조건형 — HP가 높을 때 강하다."""
    m = {"R": 2.4, "SR": 3.0, "SSR": 3.8, "UR": 5.0}[rarity]
    return ("HP 80%% 이상일 때 공격력 %s배" % _f(m),
            {"conds": {"hpAbove": {"pct": 0.8, "mult": m}}})


def _ls_hp_below(attr, role, rarity, i):
    """체력 조건형 — HP가 낮을 때 강하고 단단해진다."""
    m = {"R": 2.6, "SR": 3.4, "SSR": 4.2, "UR": 5.4}[rarity]
    sh = {"R": 0, "SR": 0.25, "SSR": 0.3, "UR": 0.35}[rarity]
    desc = "HP 50%% 이하일 때 공격력 %s배" % _f(m)
    cond = {"hpBelow": {"pct": 0.5, "mult": m}}
    if sh:
        cond["shield"] = {"pct": sh}
        desc += " · 받는 피해 %d%% 경감" % round(sh * 100)
    return desc, {"conds": cond}


def _ls_stat_skill(attr, role, rarity, i):
    """스탯·스킬 복합형 — HP·회복력을 올리고 스킬을 쓴 턴에 크게 터진다."""
    hp = {"R": 1.3, "SR": 1.4, "SSR": 1.5, "UR": 1.8}[rarity]
    rec = {"R": 1.3, "SR": 1.4, "SSR": 1.5, "UR": 1.8}[rarity]
    m = {"R": 2.4, "SR": 3.0, "SSR": 3.6, "UR": 4.4}[rarity]
    desc = "HP %s배 · 회복력 %s배 · 스킬 사용 턴 공격력 %s배" % (_f(hp), _f(rec), _f(m))
    return desc, {"hp": hp, "rec": rec, "conds": {"skillTurn": {"mult": m}}}


def _ls_base_combo(attr, role, rarity, i):
    """기본 배수 + 콤보 추가 배수(곱해진다)."""
    base = {"R": 1.8, "SR": 2.1, "SSR": 2.4, "UR": 2.6}[rarity]
    ex = {"R": 1.6, "SR": 1.9, "SSR": 2.2, "UR": 2.6}[rarity]
    desc = "공격력 %s배 · 5콤보 이상 시 추가 %s배" % (_f(base), _f(ex))
    return desc, {"atkAll": base, "conds": {"atkCombo": {"min": 5, "mult": ex}}}


def _ls_combo_shield(attr, role, rarity, i):
    """콤보 + 피해 경감 복합형."""
    m = {"R": 2.4, "SR": 3.2, "SSR": 4.2, "UR": 5.2}[rarity]
    sh = {"R": 0.15, "SR": 0.2, "SSR": 0.25, "UR": 0.3}[rarity]
    desc = "6콤보 이상 공격력 %s배 · 받는 피해 %d%% 경감" % (_f(m), round(sh * 100))
    return desc, {"conds": {"atkCombo": {"min": 6, "mult": m},
                            "shield": {"pct": sh}}}


def _ls_single(attr, role, rarity, i):
    """단일 속성 강화형 — 저등급 잡몹용."""
    a = LS_KO[attr]
    m = {"R": 1.8, "SR": 2.2, "SSR": 2.8, "UR": 3.2}[rarity]
    kw = {}
    desc = "%s 속성 공격력 %s배" % (a, _f(m))
    if role == "balance":
        kw["hp"] = 1.25
        desc += " · HP 1.25배"
    elif role == "support":
        kw["rec"] = 1.5
        desc += " · 회복력 1.5배"
    else:
        kw["moveBonus"] = 1.5
        desc += " · 드롭 조작시간 +1.5초"
    return desc, dict(atkAttr={attr: m}, **kw)


LS_KINDS = {
    "combo": _ls_combo, "attr_combo": _ls_attr_combo, "link": _ls_link,
    "attrs": _ls_attrs, "attr_set": _ls_attr_set, "attr_set2": _ls_attr_set2,
    "hp_above": _ls_hp_above, "hp_below": _ls_hp_below,
    "stat_skill": _ls_stat_skill, "base_combo": _ls_base_combo,
    "combo_shield": _ls_combo_shield, "single": _ls_single,
}

# 역할별로 조건형을 돌려 배치한다 — 같은 속성·역할이라도 리더 조건이 겹치지 않게.
LS_BY_ROLE = {
    "attacker": ["combo", "attr_combo", "link", "hp_below", "attr_set", "base_combo"],
    "balance": ["attrs", "hp_above", "link", "attr_set2", "combo_shield", "stat_skill"],
    "support": ["attr_set", "stat_skill", "attrs", "combo", "hp_above", "attr_set2"],
}


def ls_make(kind, attr, role, rarity, i, epithet):
    desc, kw = LS_KINDS[kind](attr, role, rarity, i)
    return L("%s의 %s" % (epithet, LS_NOUN[kind]), desc, **kw)


# 각성(패시브) — 역할별 기본 특성.  전투 계산과 HUD에 그대로 드러난다.
PASSIVE_BY_ROLE = {
    "attacker": {"k": "twin", "name": "2체 공격",
                 "desc": "4개 연결(강타) 시 공격력 1.5배 · 적 2체를 동시에 타격"},
    "balance": {"k": "skill", "mult": 1.12, "name": "스킬 부스트",
                "desc": "액티브 스킬 피해 1.12배"},
    "support": {"k": "heal", "mult": 1.2, "name": "회복 강화",
                "desc": "회복 드롭 회복량 1.2배"},
}


def U(uid, name, title, attr, rarity, role, cute, cost, art, skill, leader,
      hp=1.0, atk=1.0, rec=1.0, stats=None, desc="", passive=None, enemy=False, tint=0):
    base = RAR_BASE[rarity]
    rm = ROLE[role]
    if stats:
        s = dict(stats)
    else:
        s = {"hp": round(base["hp"] * rm["hp"] * hp),
             "atk": round(base["atk"] * rm["atk"] * atk),
             "rec": round(base["rec"] * rm["rec"] * rec)}
    pv = dict(PASSIVE_BY_ROLE[role])
    if passive:
        pv.update(passive)
    return {"id": uid, "name": name, "title": title, "attr": attr, "rarity": rarity,
            "role": role, "roleKo": ROLE_KO[role], "cute": cute, "cost": cost,
            "art": art, "hp": s["hp"], "atk": s["atk"], "rec": s["rec"],
            "levelMax": LEVEL_MAX[rarity], "skill": skill, "leader": leader,
            "desc": desc, "passive": pv, "enemy": bool(enemy), "tint": int(tint or 0)}


UNITS = [
    # ---------------- 기본 10종
    U("koko", "코코", "새끼 화룡", "fire", "R", "attacker", True, 10,
      "assets/unit-baby-dragon.jpg",
      S("불꽃 숨결", "브레스", "적 1체에 불 속성 공격력 6배 피해 14",
        14, [{"k": "nuke", "hits": 6.0, "attr": "fire"}]),
      L("새끼 화룡의 투지", "3콤보부터 공격력 1.8배 · 콤보당 0.6배 상승 · 6콤보 이상 3.6배",
        conds={"comboRamp": {"min": 3, "base": 1.8, "step": 0.6, "cap": 3.6}})),
    U("nyarsha", "냐르샤", "서리꽃 수인 마법사", "water", "SR", "balance", True, 14,
      "assets/unit-cat-mage.jpg",
      S("빙결의 세레나데", "더블 변환", "나무·회복 드롭을 물로 4개 변환 + 물 속성 2배 피해",
        16, [{"k": "convert", "from": ["wood", "heart"], "to": "water", "count": 4},
             {"k": "nuke", "hits": 2.0, "attr": "water"}]),
      L("서리꽃의 가호", "물·빛 동시 공격 시 공격력 2.8배 · 회복력 1.5배",
        rec=1.5, conds={"attrSets": [{"attrs": ["water", "light"], "mult": 2.8}]}),
      hp=1.0, atk=1.02),
    U("lily", "릴리", "빛의 꼬마 요정", "light", "R", "support", True, 11,
      "assets/unit-fairy-healer.jpg",
      S("치유의 가호", "회복", "최대 HP의 35% 회복 + 회복 드롭 3개 생성",
        15, [{"k": "heal", "pct": 0.35}, {"k": "make", "attr": "heart", "count": 3}]),
      L("요정의 축복", "HP 80% 이상일 때 공격력 2.0배 · 회복력 1.8배",
        rec=1.8, conds={"hpAbove": {"pct": 0.8, "mult": 2.0}}),
      rec=1.05),
    U("miho", "미호", "숲의 여우 드루이드", "wood", "SR", "balance", True, 13,
      "assets/unit-fox-druid.jpg",
      S("숲의 속삭임", "더블 변환", "불·물 드롭을 나무로 4개 변환 + 적 공격 1턴 지연",
        17, [{"k": "convert", "from": ["fire", "water"], "to": "wood", "count": 4},
             {"k": "delay", "turns": 1}]),
      L("숲의 가르침", "3속성 이상 동시 공격 시 공격력 2.6배 · HP 1.2배",
        hp=1.2, conds={"atkAttrs": {"min": 3, "mult": 2.6}}),
      atk=1.03),
    U("kuro", "쿠로", "그림자 고양이 소환사", "dark", "R", "attacker", True, 12,
      "assets/unit-shadow-kitten.jpg",
      S("그림자 소환", "브레스", "어둠 속성 6배 피해 + 빛·회복 드롭을 어둠으로 3개 변환",
        16, [{"k": "nuke", "hits": 6.0, "attr": "dark"},
             {"k": "convert", "from": ["light", "heart"], "to": "dark", "count": 3}]),
      L("그림자의 인도", "어둠 드롭 5개 이상 연결 시 공격력 2.4배 · 드롭 조작시간 +1.5초",
        moveBonus=1.5, conds={"link": {"attr": "dark", "tiers": [{"size": 5, "mult": 2.4}]}}),
      hp=0.95),
    U("vega", "베르가", "홍염의 베르가", "fire", "SR", "attacker", False, 18,
      "assets/unit-flame-warrior.jpg",
      S("홍염 대검", "인핸스", "불 속성 9배 피해 + 2턴간 불 속성 공격력 2배",
        19, [{"k": "nuke", "hits": 9.0, "attr": "fire"},
             {"k": "enhance", "attr": "fire", "mult": 2.0, "turns": 2}]),
      L("홍염의 맹세", "불 드롭 2콤보 이상 시 공격력 3.0배 · 불 드롭 3콤보 이상 시 공격력 4.6배",
        conds={"attrCombo": {"attr": "fire", "tiers": [
            {"min": 2, "mult": 3.0}, {"min": 3, "mult": 4.6}]}})),
    U("kaien", "카이엔", "빙검의 카이엔", "water", "SSR", "attacker", False, 20,
      "assets/unit-ice-swordsman.jpg",
      S("빙검·월하", "브레스", "물 속성 12배 피해 + 적 공격 1턴 지연",
        22, [{"k": "nuke", "hits": 12.0, "attr": "water"}, {"k": "delay", "turns": 1}]),
      L("빙검의 서약", "4콤보부터 공격력 3.0배 · 콤보당 1.2배 상승 · 8콤보 이상 7.8배",
        conds={"comboRamp": {"min": 4, "base": 3.0, "step": 1.2, "cap": 7.8}}),
      hp=1.05),
    U("adel", "아델", "성광의 아델", "light", "SSR", "support", False, 22,
      "assets/unit-paladin.jpg",
      S("성광의 심판", "수호", "최대 HP 40% 회복 + 빛 6배 피해 + 2턴간 받는 피해 50% 감소",
        24, [{"k": "heal", "pct": 0.40}, {"k": "nuke", "hits": 6.0, "attr": "light"},
             {"k": "shield", "pct": 0.5, "turns": 2}]),
      L("성광의 맹세", "HP 1.5배 · 회복력 1.5배 · 스킬 사용 턴 공격력 3.6배",
        hp=1.5, rec=1.5, conds={"skillTurn": {"mult": 3.6}})),
    U("selene", "셀레네", "심연의 셀레네", "dark", "SSR", "attacker", False, 24,
      "assets/unit-dark-sorceress.jpg",
      S("심연의 손아귀", "위압", "적 현재 HP의 20% 피해 + 적 공격 3턴 지연 + 어둠 7배 피해 + 2턴간 어둠 공격력 2배",
        25, [{"k": "gravity", "pct": 0.2}, {"k": "delay", "turns": 3},
             {"k": "nuke", "hits": 7.0, "attr": "dark"},
             {"k": "enhance", "attr": "dark", "mult": 2.0, "turns": 2}]),
      L("심연의 유혹", "HP 50% 이하일 때 공격력 4.2배 · 받는 피해 30% 경감",
        conds={"hpBelow": {"pct": 0.5, "mult": 4.2}, "shield": {"pct": 0.3}}),
      hp=0.93, atk=1.06),
    U("roen", "로엔", "천궁의 로엔", "wood", "SSR", "attacker", False, 20,
      "assets/unit-elf-ranger.jpg",
      S("천궁·연사", "브레스", "나무 속성 14배 관통 피해", 23,
        [{"k": "nuke", "hits": 14.0, "attr": "wood"}]),
      L("천궁의 시선", "같은 속성 6개 이상 연결 시 공격력 4.0배 · 같은 속성 8개 이상 연결 시 공격력 6.0배",
        conds={"link": {"attr": None, "tiers": [
            {"size": 6, "mult": 4.0}, {"size": 8, "mult": 6.0}]}}),
      hp=1.02),

    # ---------------- 진화체 10종
    U("koko_x", "염룡 코코", "홍련의 염룡 코코", "fire", "SR", "attacker", True, 15,
      "assets/unit-koko-x.jpg",
      S("홍련의 포효", "브레스", "불 속성 9배 피해 + 불 드롭 2개 생성",
        18, [{"k": "nuke", "hits": 9.0, "attr": "fire"}, {"k": "make", "attr": "fire", "count": 2}]),
      L("홍련의 지배", "4콤보부터 공격력 2.4배 · 콤보당 0.8배 상승 · 7콤보 이상 4.8배",
        conds={"comboRamp": {"min": 4, "base": 2.4, "step": 0.8, "cap": 4.8}})),
    U("nyarsha_x", "대마도사 냐르샤", "창해의 대마도사 냐르샤", "water", "SSR", "balance", True, 19,
      "assets/unit-nyarsha-x.jpg",
      S("창해의 대현문", "더블 변환", "나무·회복 드롭을 물로 5개 변환 + 물 3.2배 피해",
        19, [{"k": "convert", "from": ["wood", "heart"], "to": "water", "count": 5},
             {"k": "nuke", "hits": 3.2, "attr": "water"}]),
      L("창해의 지휘", "물·나무·어둠 동시 공격 시 공격력 4.0배 · 받는 피해 25% 경감",
        conds={"attrSets": [{"attrs": ["water", "wood", "dark"], "mult": 4.0,
                            "shield": 0.25}]}),
      atk=1.02),
    U("lily_x", "수호천사 릴리", "성휘의 수호천사 릴리", "light", "SR", "support", True, 16,
      "assets/unit-lily-x.jpg",
      S("성휘의 빛무리", "수호", "최대 HP 50% 회복 + 회복 드롭 4개 생성 + 2턴간 받는 피해 30% 감소",
        18, [{"k": "heal", "pct": 0.50}, {"k": "make", "attr": "heart", "count": 4},
             {"k": "shield", "pct": 0.3, "turns": 2}]),
      L("성휘의 수호", "3속성 이상 동시 공격 시 공격력 2.6배 · 회복력 1.6배",
        rec=1.6, conds={"atkAttrs": {"min": 3, "mult": 2.6}}),
      rec=1.05),
    U("miho_x", "구미호 미호", "선목의 구미호 미호", "wood", "SSR", "balance", True, 18,
      "assets/unit-miho-x.jpg",
      S("구미의 환영", "위압", "불·물 드롭을 나무로 5개 변환 + 적 전체의 공격 2턴 지연",
        20, [{"k": "convert", "from": ["fire", "water"], "to": "wood", "count": 5},
             {"k": "delay", "turns": 2, "all": True}]),
      L("구미호의 홀림", "나무·빛·어둠 동시 공격 시 공격력 4.0배 · HP 1.3배",
        hp=1.3, conds={"attrSets": [{"attrs": ["wood", "light", "dark"], "mult": 4.0}]}),
      atk=1.03),
    U("kuro_x", "흑묘 쿠로", "월식의 흑묘 쿠로", "dark", "SR", "attacker", True, 17,
      "assets/unit-kuro-x.jpg",
      S("월식의 사슬", "브레스", "어둠 8배 피해 + 빛·회복 드롭을 어둠으로 4개 변환",
        18, [{"k": "nuke", "hits": 8.0, "attr": "dark"},
             {"k": "convert", "from": ["light", "heart"], "to": "dark", "count": 4}]),
      L("월식의 계약", "어둠 드롭 2콤보 이상 시 공격력 3.0배 · 어둠 드롭 3콤보 이상 시 공격력 4.6배",
        conds={"attrCombo": {"attr": "dark", "tiers": [
            {"min": 2, "mult": 3.0}, {"min": 3, "mult": 4.6}]}}),
      hp=0.95),
    U("vega_x", "용기사 베르가", "연옥의 용기사 베르가", "fire", "SSR", "attacker", False, 23,
      "assets/unit-vega-x.jpg",
      S("연옥참", "인핸스", "불 12배 피해 + 2턴간 불 속성 공격력 2.2배",
        22, [{"k": "nuke", "hits": 12.0, "attr": "fire"},
             {"k": "enhance", "attr": "fire", "mult": 2.2, "turns": 2}]),
      L("연옥의 군주", "공격력 2.4배 · 5콤보 이상 시 추가 2.2배",
        atkAll=2.4, atkCombo={"min": 5, "mult": 2.2})),
    U("kaien_x", "검성 카이엔", "극빙의 검성 카이엔", "water", "UR", "attacker", False, 27,
      "assets/unit-kaien-x.jpg",
      S("극빙·설화", "브레스", "물 16배 피해 + 적 공격 2턴 지연",
        24, [{"k": "nuke", "hits": 16.0, "attr": "water"}, {"k": "delay", "turns": 2}]),
      L("극빙의 경지", "5콤보부터 공격력 3.6배 · 콤보당 1.5배 상승 · 9콤보 이상 9.6배",
        conds={"comboRamp": {"min": 5, "base": 3.6, "step": 1.5, "cap": 9.6}}),
      hp=1.05),
    U("adel_x", "대천사 아델", "성역의 대천사 아델", "light", "UR", "support", False, 29,
      "assets/unit-adel-x.jpg",
      S("천상의 심판", "수호", "최대 HP 55% 회복 + 빛 8배 피해 + 2턴간 받는 피해 50% 감소",
        26, [{"k": "heal", "pct": 0.55}, {"k": "nuke", "hits": 8.0, "attr": "light"},
             {"k": "shield", "pct": 0.5, "turns": 2}]),
      L("성역의 심판", "HP 1.8배 · 회복력 1.8배 · 스킬 사용 턴 공격력 4.4배",
        hp=1.8, rec=1.8, conds={"skillTurn": {"mult": 4.4}})),
    U("selene_x", "마녀 셀레네", "허무의 마녀 셀레네", "dark", "UR", "attacker", False, 30,
      "assets/unit-selene-x.jpg",
      S("허무 개방", "위압", "적 공격 4턴 지연 + 어둠 10배 피해 + 2턴간 어둠 공격력 2.2배",
        28, [{"k": "delay", "turns": 4}, {"k": "nuke", "hits": 10.0, "attr": "dark"},
             {"k": "enhance", "attr": "dark", "mult": 2.2, "turns": 2}]),
      L("허무의 손아귀", "어둠 드롭 2콤보 이상 시 공격력 4.4배 · 어둠 드롭 3콤보 이상 시 공격력 7.2배",
        conds={"attrCombo": {"attr": "dark", "tiers": [
            {"min": 2, "mult": 4.4}, {"min": 3, "mult": 7.2}]}}),
      hp=0.93, atk=1.06),
    U("roen_x", "대현자 로엔", "천궁의 대현자 로엔", "wood", "UR", "attacker", False, 27,
      "assets/unit-roen-x.jpg",
      S("성좌의 궁", "브레스", "나무 18배 관통 피해 + 방어 무시 고정 데미지 20000",
        25, [{"k": "nuke", "hits": 18.0, "attr": "wood"},
             {"k": "fixed", "dmg": 20000, "all": True}]),
      L("성좌의 통찰", "5속성 동시 공격 시 공격력 4.6배 · +1콤보 가산",
        conds={"atkAttrs": {"min": 5, "mult": 4.6}, "comboAdd": 1}),
      hp=1.02),
]

# ---------------- 진화 재료 캐릭터(리틀 드래곤) — 던전 드랍
LITTLET_STATS = {"hp": 1200, "atk": 320, "rec": 120}
for _a in ATTRS:
    UNITS.append(U(
        "littlet_%s" % _a, "%s 리틀 드래곤" % ATTR_KO[_a], "진화 재료 몬스터", _a, "R",
        "balance", True, 3, "assets/unit-littlet-%s.jpg" % _a,
        S("작은 숨결", "브레스", "적 1체에 %s 속성 공격력 2배 피해" % ATTR_KO[_a], 10,
          [{"k": "nuke", "hits": 2.0, "attr": _a}]),
        L("리틀의 응원", "%s 속성 공격력 1.5배" % ATTR_KO[_a], atkAttr={_a: 1.5}),
        stats=LITTLET_STATS,
        desc="진화 합성의 재료로 쓰이는 몬스터. 강화 재료로 먹일 수도 있다."))

# ---------------- 적 캐릭터(던전 등장 · 클리어 시 낮은 확률 획득)
# 던전 웨이브에 나오는 적은 모두 이 목록의 캐릭터이며, 도감·박스·파티에 그대로 쓴다.
def FOE(uid, name, title, attr, rarity, role, art, cost, skill_name, hits,
        leader_mult, every=4, extra=None, desc="", passive=None, tint=0, leader=None):
    effs = [{"k": "nuke", "hits": hits, "attr": attr}]
    if extra:
        effs.append(extra)
    _FOE_SEQ[0] += 1
    if leader is None:
        if rarity == "R":
            kinds = ["single", "attr_set2", "link", "attr_combo"]
            kind = kinds[(_FOE_SEQ[0] + ATTRS.index(attr)) % len(kinds)]
            if kind == "single":
                leader = L(name + "의 위세", "%s 속성 공격력 %.1f배" % (ATTR_KO[attr], leader_mult),
                           atkAttr={attr: leader_mult})
            else:
                leader = ls_make(kind, attr, role, rarity, _FOE_SEQ[0], name)
        else:
            kinds = ["attr_combo", "link", "combo", "attr_set", "attr_set2",
                     "base_combo", "hp_below"]
            kind = kinds[(_FOE_SEQ[0] + ATTRS.index(attr) * 2) % len(kinds)]
            leader = ls_make(kind, attr, role, rarity, _FOE_SEQ[0], name)
    return U(uid, name, title, attr, rarity, role, False, cost, art,
             S(skill_name, "브레스", "%s 속성 %s배 피해" % (ATTR_KO[attr], hits), 16, effs),
             leader,
             desc=desc or "던전에 출현하는 적 캐릭터. 클리어하면 낮은 확률로 획득할 수 있다.",
             passive=passive, enemy=True, tint=tint)


_FOE_SEQ = [0]


UNITS.extend([
    # 불 — 화염 신전
    FOE("imp_fire", "불꽃 임프", "타오르는 장난꾸러기", "fire", "R", "attacker",
        "assets/foe-imp-fire.jpg", 8, "불티 세례", 3.0, 1.6),
    FOE("lizard_fire", "용암 도마뱀", "흐르는 용암의 사냥꾼", "fire", "R", "balance",
        "assets/foe-lizard-fire.jpg", 9, "마그마 꼬리", 2.6, 1.5),
    FOE("golem_fire", "화염 골렘", "정염의 수문장", "fire", "SR", "balance",
        "assets/foe-golem-fire.jpg", 14, "홍염 강타", 6.0, 2.0),
    FOE("ignis", "이그니스", "타오르는 폭룡", "fire", "SSR", "attacker",
        "assets/foe-ignis.jpg", 22, "폭룡의 숨결", 10.0, 2.8,
        extra={"k": "delay", "turns": 1}),
    # 나무 — 고목의 성소
    FOE("moss_wood", "이끼 정령", "숲의 새싹지기", "wood", "R", "support",
        "assets/foe-moss.jpg", 8, "이끼의 가호", 2.4, 1.5),
    FOE("thorn_wood", "가시 덩굴", "가시밭의 덫", "wood", "R", "attacker",
        "assets/foe-thorn.jpg", 9, "가시 채찍", 3.0, 1.6),
    FOE("wraith_wood", "수호 원혼", "고목의 파수꾼", "wood", "SR", "balance",
        "assets/foe-guardwood.jpg", 14, "뿌리 강타", 5.6, 2.0),
    FOE("argentha", "아르젠타", "고목의 여왕", "wood", "SSR", "support",
        "assets/foe-argentha.jpg", 22, "세계수의 채찍", 9.0, 2.8,
        extra={"k": "heal", "pct": 0.18}),
    # 물 — 빙결 심연
    FOE("sprite_ice", "서리 정령", "눈꽃의 속삭임", "water", "R", "support",
        "assets/foe-sprite-ice.jpg", 8, "서리 가호", 2.2, 1.5),
    FOE("crab_ice", "빙하 게", "얼음껍질 집게", "water", "R", "balance",
        "assets/foe-crab-ice.jpg", 9, "빙결 집게", 2.8, 1.5),
    FOE("knight_ice", "빙결 기사", "얼어붙은 검", "water", "SR", "attacker",
        "assets/foe-knight-ice.jpg", 14, "빙검 일섬", 6.4, 2.0),
    FOE("leviathan", "레비아탄", "얼어붙은 바다뱀", "water", "SSR", "attacker",
        "assets/foe-leviathan.jpg", 22, "심해의 포효", 10.0, 2.8,
        extra={"k": "delay", "turns": 2}),
    # 어둠 — 망각의 왕좌
    FOE("wraith_dark", "심연 망령", "그림자에 잠긴 자", "dark", "R", "attacker",
        "assets/foe-wraith-dark.jpg", 9, "망령의 손아귀", 3.0, 1.6),
    FOE("obsidian", "흑요석 파수꾼", "왕좌의 문지기", "dark", "R", "balance",
        "assets/foe-obsidian.jpg", 9, "흑요석 방패", 2.6, 1.5,
        passive={"k": "skill", "mult": 1.15}),
    FOE("knight_oblivion", "망각의 기사", "기억을 베는 검", "dark", "SR", "attacker",
        "assets/foe-knight-oblivion.jpg", 14, "망각참", 6.4, 2.0),
    FOE("valzarok", "발자로크", "심연의 마왕", "dark", "SSR", "attacker",
        "assets/foe-valzarok.jpg", 22, "심연 강림", 10.0, 2.8,
        extra={"k": "enhance", "attr": "dark", "mult": 1.8, "turns": 2}),
    # 빛 — 천공의 성역
    FOE("wisp_light", "성광 위스프", "빛의 티끌", "light", "R", "support",
        "assets/foe-wisp-light.jpg", 8, "성광 치유", 2.2, 1.5),
    FOE("cloud_guard", "구름 수호자", "하늘의 문지기", "light", "R", "balance",
        "assets/foe-cloud-guard.jpg", 9, "구름 강타", 2.6, 1.5),
    FOE("executor", "심판의 집행자", "광휘의 창", "light", "SR", "attacker",
        "assets/foe-executor.jpg", 14, "심판의 창", 6.2, 2.0),
    FOE("aurel", "아우렐", "심판의 대천사", "light", "SSR", "support",
        "assets/foe-aurel.jpg", 22, "천상의 심판", 9.0, 2.6,
        extra={"k": "heal", "pct": 0.25}),
    # 리틀 드래곤 무리
    FOE("littlet_captain", "리틀 드래곤 대장", "무리의 대장", "water", "SR", "balance",
        "assets/foe-littlet-captain.jpg", 12, "대장의 외침", 3.4, 1.8),
])

# ================================================================ 확장 로스터 (도감 250종)
# 기존 46종(기본 10 · 진화체 10 · 리틀 5 · 던전 적 20 · 대장 1)에
# 5속성 × 30종 = 150종의 수호자 계보 + 한정 2종 + 신규 던전 적 52종을 더해 250종을 채운다.
#
# 용량·속도 관리: 이미지를 250장 새로 만들지 않는다. 보유한 고화질 일러스트를 계보별로
# 재사용하고, tint(색조 회전)와 레어리티 프레임·한계돌파 연출로 계통을 구분한다.
# 새로 생성한 일러스트는 핵심 UR 5종과 챌린지 보스 4종뿐이다.
ART_POOL = {
    "fire": ["assets/unit-emberblade-x.jpg", "assets/unit-flame-warrior.jpg",
             "assets/unit-koko-x.jpg", "assets/unit-vega-x.jpg", "assets/unit-baby-dragon.jpg",
             "assets/foe-ignis.jpg", "assets/foe-golem-fire.jpg", "assets/foe-lizard-fire.jpg",
             "assets/foe-imp-fire.jpg"],
    "water": ["assets/unit-tidepriest-x.jpg", "assets/unit-ice-swordsman.jpg",
              "assets/unit-nyarsha-x.jpg", "assets/unit-kaien-x.jpg", "assets/unit-cat-mage.jpg",
              "assets/foe-leviathan.jpg", "assets/foe-knight-ice.jpg", "assets/foe-crab-ice.jpg",
              "assets/foe-sprite-ice.jpg"],
    "wood": ["assets/unit-worldtree-x.jpg", "assets/unit-elf-ranger.jpg",
             "assets/unit-miho-x.jpg", "assets/unit-roen-x.jpg", "assets/unit-fox-druid.jpg",
             "assets/foe-argentha.jpg", "assets/foe-guardwood.jpg", "assets/foe-thorn.jpg",
             "assets/foe-moss.jpg"],
    "light": ["assets/unit-lightoath-x.jpg", "assets/unit-paladin.jpg",
              "assets/unit-lily-x.jpg", "assets/unit-adel-x.jpg", "assets/unit-fairy-healer.jpg",
              "assets/foe-aurel.jpg", "assets/foe-executor.jpg", "assets/foe-cloud-guard.jpg",
              "assets/foe-wisp-light.jpg"],
    "dark": ["assets/unit-endlord-x.jpg", "assets/unit-dark-sorceress.jpg",
             "assets/unit-kuro-x.jpg", "assets/unit-selene-x.jpg", "assets/unit-shadow-kitten.jpg",
             "assets/foe-valzarok.jpg", "assets/foe-knight-oblivion.jpg", "assets/foe-obsidian.jpg",
             "assets/foe-wraith-dark.jpg"],
}

EXP_NAMES = {
    "fire": ["카엘리아", "리오나", "볼칸", "사하르", "엘드라", "그레온", "아샤", "테온",
             "루비나", "자르간", "미레아", "카르멘", "이슬라", "노아르", "세르반", "아그니카",
             "피렌", "도르가", "하르니", "유그나", "벨카", "시에라", "오르카", "크림손",
             "라니아", "젠타", "무르간", "아린", "텔라", "소르가"],
    "water": ["티아나", "레비나", "세이렌", "모르가", "아오린", "시린", "네레이", "카루아",
              "유리카", "하이든", "루나미", "페트라", "오르세", "미르네", "잘디", "코랄린",
              "아스텔", "유빙", "라르스", "이스카", "보레아", "슈텐", "아르네", "카이사",
              "네로아", "미쉘", "오를레", "시엘", "타이렌", "루시안"],
    "wood": ["아르니", "실바나", "로웬", "테라", "베르단", "이샤", "카르나", "무영",
             "하로", "페른", "올리브", "라온", "다래", "버들", "청람", "산들",
             "세이안", "모란", "창포", "느티", "솔비", "오얏", "앵초", "녹두",
             "이파", "단풍", "물푸레", "조릿대", "참나", "백일"],
    "light": ["루미나", "세라핌", "리브라", "오로라", "루체", "엘리사", "마리엘", "시온",
              "솔라", "베스타", "카나", "하늘", "은하", "백야", "서광", "미카엘",
              "가브리", "라파엘", "우리엘", "산다", "파엘", "유디트", "크리스", "샤론",
              "로제타", "아그네", "이리스", "루시엘", "테레사", "노벨"],
    "dark": ["세피아", "녹스", "카르마", "베일", "미르카", "자하르", "오르페", "리리아",
             "도로시", "아네모", "셰이드", "코르보", "네크로", "바르가", "모르스", "헤카테",
             "타로스", "리제트", "베스퍼", "아비스", "크로우", "메두사", "사마엘", "오필리아",
             "무명", "이브닉", "테네브라", "우르수", "카이로", "제로스"],
}

EXP_EPITHET = {
    "fire": ["홍염", "용암", "정염", "불씨", "화룡", "잔화", "적염", "염옥", "열화", "융철",
             "불꽃", "화신"],
    "water": ["심해", "빙해", "서리", "청람", "조류", "해일", "수정", "빙결", "한천", "파도",
              "물결", "빙성"],
    "wood": ["고목", "세계수", "이끼", "가시", "새순", "녹림", "천년", "수림", "청엽", "뿌리",
             "정령", "낙엽"],
    "light": ["성광", "천공", "백금", "심판", "성화", "광휘", "서광", "성좌", "여명", "천상",
              "찬가", "성역"],
    "dark": ["심연", "그림자", "망각", "흑요", "공허", "종막", "어둠", "무명", "야상", "균열",
             "저주", "묘비"],
}

ROLE_NOUN = {
    "attacker": ["검사", "창병", "사냥꾼", "검무"],
    "balance": ["수호자", "기사", "방패병", "무희"],
    "support": ["사제", "현자", "치유사", "주술사"],
}

# (레어리티, 역할) 30칸 — 앞 13칸은 진화 계보, 뒤 17칸은 단독 캐릭터
EXP_PLAN = [
    ("R", "attacker"), ("SR", "attacker"), ("SSR", "attacker"),
    ("R", "balance"), ("SR", "balance"), ("SSR", "balance"),
    ("R", "support"), ("SR", "support"), ("SSR", "support"),
    ("SR", "attacker"), ("UR", "attacker"),
    ("SR", "balance"), ("UR", "balance"),
    ("R", "attacker"), ("R", "balance"), ("R", "support"), ("R", "attacker"),
    ("R", "balance"), ("R", "support"), ("R", "balance"),
    ("SR", "support"), ("SR", "attacker"), ("SR", "balance"), ("SR", "support"),
    ("SR", "attacker"), ("SR", "balance"),
    ("SSR", "attacker"), ("SSR", "support"), ("SSR", "balance"),
    ("UR", "support"),
]
# 진화 계보: 앞 인덱스 → 뒷 인덱스
EXP_CHAIN = {0: 1, 1: 2, 3: 4, 4: 5, 6: 7, 7: 8, 9: 10, 11: 12}

EXP_COST = {"R": 8, "SR": 12, "SSR": 17, "UR": 24}


def _exp_skill(attr, ep, role, rarity, i):
    """확장 로스터의 액티브 스킬 — 역할과 순번에 따라 메커니즘을 돌려 쓴다.

    브레스(배수 피해)·더블 변환·전체 진·인핸스·그라비티·고정 데미지·턴 밀기·
    조작시간·콤보 가산·회복·방패를 고르게 배분한다.
    """
    a = ATTR_KO[attr]
    o = _others(attr)
    o1 = ATTR_KO[o[i % 4]]
    o2 = ATTR_KO[o[(i + 1) % 4]]
    hits = {"R": 3.5, "SR": 5.5, "SSR": 9.0, "UR": 14.0}[rarity]
    cd = {"R": 12, "SR": 15, "SSR": 19, "UR": 22}[rarity]

    if role == "attacker":
        v = i % 6
        if v == 0:
            turns = 1 if rarity in ("R", "SR") else 2
            return S("%s의 일섬" % ep, "브레스",
                     "%s 속성 공격력 %s배 피해 + 적 공격 %d턴 지연" % (a, _f(hits), turns),
                     cd, [{"k": "nuke", "hits": hits, "attr": attr},
                          {"k": "delay", "turns": turns}])
        if v == 1:
            pct = {"R": 20, "SR": 22, "SSR": 25, "UR": 30}[rarity]
            return S("%s의 종말" % ep, "위압",
                     "적 현재 HP의 %d%% 피해 + %s 속성 공격력 %s배 피해" % (
                         pct, a, _f(round(hits * 0.6, 1))),
                     cd + 4, [{"k": "gravity", "pct": pct / 100.0},
                              {"k": "nuke", "hits": round(hits * 0.6, 1), "attr": attr}])
        if v == 2:
            dmg = {"R": 8000, "SR": 15000, "SSR": 30000, "UR": 50000}[rarity]
            return S("%s의 분쇄" % ep, "더블 변환",
                     "%s 드롭 전부를 %s%s 변환 + 방어 무시 고정 데미지 %d" % (o1, a, _ro(attr), dmg),
                     cd + 3, [{"k": "convert", "from": [o[i % 4]], "to": attr, "all": True},
                              {"k": "fixed", "dmg": dmg, "all": True}])
        if v == 3:
            mult = {"R": 1.8, "SR": 2.0, "SSR": 2.2, "UR": 2.4}[rarity]
            return S("%s의 참격" % ep, "인핸스",
                     "%s 속성 공격력 %s배 피해 + 2턴간 %s 속성 공격력 %s배" % (
                         a, _f(hits), a, _f(mult)),
                     cd + 1, [{"k": "nuke", "hits": hits, "attr": attr},
                              {"k": "enhance", "attr": attr, "mult": mult, "turns": 2}])
        if v == 4:
            turns = 2 if rarity in ("R", "SR") else 3
            return S("%s의 절단" % ep, "위압",
                     "적 전체의 공격 %d턴 지연 + %s 속성 공격력 %s배 피해" % (
                         turns, a, _f(round(hits * 0.8, 1))),
                     cd + 3, [{"k": "delay", "turns": turns, "all": True},
                              {"k": "nuke", "hits": round(hits * 0.8, 1), "attr": attr}])
        return S("%s의 파동" % ep, "더블 변환",
                 "판 전체를 %s%s 변환 + %s 속성 공격력 %s배 피해" % (
                     _ko_set([attr, o[i % 4]]), _ro_of([o[i % 4]]), a,
                     _f(round(hits * 0.55, 1))),
                 cd + 3, [{"k": "board", "colors": [attr, o[i % 4]]},
                          {"k": "nuke", "hits": round(hits * 0.55, 1), "attr": attr}])

    if role == "balance":
        v = i % 5
        n = {"R": 2, "SR": 3, "SSR": 3, "UR": 4}[rarity]
        bh = {"R": 1.4, "SR": 2.0, "SSR": 3.0, "UR": 4.5}[rarity]
        bcd = {"R": 13, "SR": 16, "SSR": 19, "UR": 22}[rarity]
        if v == 0:
            return S("%s의 파동" % ep, "더블 변환",
                     "%s·회복 드롭 %d개를 %s%s 변환 + %s 속성 공격력 %s배 피해" % (
                         o1, n, a, _ro(attr), a, _f(bh)), bcd,
                     [{"k": "convert", "from": [o[i % 4], "heart"], "to": attr, "count": n},
                      {"k": "nuke", "hits": bh, "attr": attr}])
        if v == 1:
            return S("%s의 진격" % ep, "더블 변환",
                     "판 전체를 %s%s 변환 + %s 속성 공격력 %s배 피해" % (
                         _ko_set([attr, o[i % 4], o[(i + 1) % 4]]),
                         _ro_of([o[(i + 1) % 4]]), a, _f(round(bh * 0.8, 1))),
                     bcd + 3, [{"k": "board", "colors": [attr, o[i % 4], o[(i + 1) % 4]]},
                               {"k": "nuke", "hits": round(bh * 0.8, 1), "attr": attr}])
        if v == 2:
            mult = {"R": 1.6, "SR": 1.8, "SSR": 2.0, "UR": 2.2}[rarity]
            return S("%s의 분쇄" % ep, "인핸스",
                     "2턴간 모든 속성 공격력 %s배 + %s 속성 공격력 %s배 피해" % (
                         _f(mult), a, _f(bh)), bcd + 2,
                     [{"k": "enhance", "attr": "all", "mult": mult, "turns": 2},
                      {"k": "nuke", "hits": bh, "attr": attr}])
        if v == 3:
            pct = {"R": 15, "SR": 18, "SSR": 20, "UR": 25}[rarity]
            return S("%s의 해일" % ep, "더블 변환",
                     "%s 드롭 전부를 %s%s 변환 + 최대 HP의 %d%% 회복 + %s 속성 공격력 %s배 피해" % (
                         o1, a, _ro(attr), pct, a, _f(max(1.2, round(bh * 0.7, 1)))), bcd + 1,
                     [{"k": "convert", "from": [o[i % 4]], "to": attr, "all": True},
                      {"k": "heal", "pct": pct / 100.0},
                      {"k": "nuke", "hits": max(1.2, round(bh * 0.7, 1)), "attr": attr}])
        pct = {"R": 15, "SR": 18, "SSR": 20, "UR": 25}[rarity]
        return S("%s의 진격" % ep, "더블 변환",
                 "판 전체를 %s%s 변환 + 최대 HP의 %d%% 회복 + %s 속성 공격력 %s배 피해" % (
                     _ko_set([attr, o[i % 4]]), _ro_of([o[i % 4]]), pct, a,
                     _f(max(1.2, round(bh * 0.5, 1)))), bcd + 2,
                 [{"k": "board", "colors": [attr, o[i % 4]]},
                  {"k": "heal", "pct": pct / 100.0},
                  {"k": "nuke", "hits": max(1.2, round(bh * 0.5, 1)), "attr": attr}])

    # support
    v = i % 5
    pct = {"R": 0.25, "SR": 0.30, "SSR": 0.36, "UR": 0.45}[rarity]
    pc = int(round(pct * 100))
    made = 2 if rarity in ("R", "SR") else 3
    scd = {"R": 14, "SR": 16, "SSR": 20, "UR": 24}[rarity]
    if v == 0:
        return S("%s의 가호" % ep, "회복",
                 "최대 HP의 %d%% 회복 + 회복 드롭 %d개 생성" % (pc, made), scd,
                 [{"k": "heal", "pct": pct}, {"k": "make", "attr": "heart", "count": made}])
    if v == 1:
        sh = {"R": 0.4, "SR": 0.5, "SSR": 0.5, "UR": 0.6}[rarity]
        turns = 2 if rarity in ("R", "SR") else 3
        return S("%s의 성역" % ep, "수호",
                 "최대 HP의 %d%% 회복 + %d턴간 받는 피해 %d%% 감소" % (
                     pc, turns, round(sh * 100)), scd + 2,
                 [{"k": "heal", "pct": pct}, {"k": "shield", "pct": sh, "turns": turns}])
    if v == 2:
        turns = {"R": 1, "SR": 2, "SSR": 2, "UR": 3}[rarity]
        return S("%s의 축복" % ep, "회복",
                 "최대 HP의 %d%% 회복 + 적 전체의 공격 %d턴 지연 + 회복 드롭 %d개 생성" % (
                     pc, turns, made), scd + 1,
                 [{"k": "heal", "pct": pct}, {"k": "delay", "turns": turns, "all": True},
                  {"k": "make", "attr": "heart", "count": made}])
    if v == 3:
        sec = {"R": 3, "SR": 3, "SSR": 4, "UR": 4}[rarity]
        return S("%s의 창세" % ep, "회복",
                 "2턴간 드롭 조작시간 +%d초 + 최대 HP의 %d%% 회복" % (sec, pc), scd + 1,
                 [{"k": "moveUp", "sec": sec, "turns": 2}, {"k": "heal", "pct": pct},
                  {"k": "make", "attr": "heart", "count": made}])
    cb = {"R": 1, "SR": 1, "SSR": 2, "UR": 2}[rarity]
    return S("%s의 치유" % ep, "회복",
             "1턴간 +%d콤보 + 최대 HP의 %d%% 회복 + 회복 드롭 %d개 생성" % (cb, pc, made), scd,
             [{"k": "comboUp", "n": cb, "turns": 1}, {"k": "heal", "pct": pct},
              {"k": "make", "attr": "heart", "count": made}])


def _exp_leader(attr, ep, role, rarity, i):
    """확장 로스터의 리더스킬 — 역할별 조건형을 순번과 속성으로 돌려 배치한다."""
    kinds = LS_BY_ROLE[role]
    kind = kinds[(i + ATTRS.index(attr)) % len(kinds)]
    return ls_make(kind, attr, role, rarity, i, ep)




def clamp_tint(t):
    """색조 회전을 ±45도로 제한한다 — 계통은 구분되지만 속성 색감은 남는다."""
    return int(round((((int(t) + 45) % 90) - 45) / 5.0)) * 5


def _exp_tint(i, art_i):
    return clamp_tint(i * 37 + art_i * 23)


EXP_EVOLUTIONS = {}

for _attr in ATTRS:
    _names = EXP_NAMES[_attr]
    _eps = EXP_EPITHET[_attr]
    _pool = ART_POOL[_attr]
    for _i, (_rar, _role) in enumerate(EXP_PLAN):
        _ep = _eps[_i % 12]
        _noun = ROLE_NOUN[_role][(_i // 12) % 4]
        # 레어리티에 맞는 그림대를 고른다: UR=대표 일러스트, SSR/SR=캐릭터, R=적 계열
        _ri = ["attacker", "balance", "support"].index(_role)
        if _rar == "UR":
            _art_i = 0
        elif _rar == "SSR":
            _art_i = 1 + (_i + _ri) % 3
        elif _rar == "SR":
            _art_i = 2 + (_i + _ri) % 3
        else:
            _art_i = 5 + (_i + _ri) % 4
        _uid = "ex_%s_%02d" % (_attr, _i + 1)
        UNITS.append(U(
            _uid, _names[_i], "%s의 %s" % (_ep, _noun), _attr, _rar, _role,
            _role == "support", EXP_COST[_rar] + (_i % 3), _pool[_art_i],
            _exp_skill(_attr, _eps[_i % 12], _role, _rar, _i),
            _exp_leader(_attr, _eps[_i % 12], _role, _rar, _i),
            hp=1.0 + 0.02 * (_i % 5), atk=1.0 + 0.02 * ((_i * 3) % 5),
            tint=_exp_tint(_i, _art_i),
            desc="%s 계보의 %s." % (_ep, _noun)))
        if _i in EXP_CHAIN:
            _to = "ex_%s_%02d" % (_attr, EXP_CHAIN[_i] + 1)
            _trar = EXP_PLAN[EXP_CHAIN[_i]][0]
            _gold = {"SR": 1800, "SSR": 4200, "UR": 12000}[_trar]
            _mats = {"SR": [("rune", 3), ("spirit", 1)],
                     "SSR": [("rune", 5), ("spirit", 2), ("seed", 1)],
                     "UR": [("rune", 7), ("spirit", 3), ("flower", 2)]}[_trar]
            EXP_EVOLUTIONS[_uid] = {
                "to": _to, "gold": _gold,
                "mats": [("%s_%s" % (k, _attr), n) for k, n in _mats],
                "units": [("littlet_%s" % _attr, 1)] if _trar == "UR" else [],
            }

# 한정 2종 — 새로 생성한 일러스트를 쓰는 최상위 수호자
UNITS.append(U("ex_arcana", "아르카나", "성역의 창시자", "light", "UR", "support", False, 30,
               "assets/boss-descend.jpg",
               S("창세의 빛", "수호", "판 전체를 불·물·나무·빛·어둠·회복으로 변환 + 최대 HP 60% 회복 + 3턴간 받는 피해 60% 감소 + 빛 12배 피해",
                 30, [{"k": "board", "colors": ["fire", "water", "wood", "light", "dark", "heart"]},
                      {"k": "heal", "pct": 0.6},
                      {"k": "shield", "pct": 0.6, "turns": 3},
                      {"k": "nuke", "hits": 12.0, "attr": "light"}]),
               L("성역의 창세", "5속성 동시 공격 시 공격력 5.0배 · +1콤보 가산 · HP 1.8배 · 회복력 2.0배",
                 hp=1.8, rec=2.0,
                 conds={"atkAttrs": {"min": 5, "mult": 5.0}, "comboAdd": 1}),
               hp=1.05, desc="성역을 세운 최초의 수호자. 모든 빛의 근원."))
UNITS.append(U("ex_nihil", "니힐", "종막의 지배자", "dark", "UR", "attacker", False, 31,
               "assets/boss-eternal.jpg",
               S("종막 선고", "위압", "적 공격 3턴 지연 + 적 현재 HP의 25% 피해 + 어둠 16배 피해 + 2턴간 어둠 공격력 2.4배",
                 29, [{"k": "delay", "turns": 3},
                      {"k": "gravity", "pct": 0.25},
                      {"k": "nuke", "hits": 16.0, "attr": "dark"},
                      {"k": "enhance", "attr": "dark", "mult": 2.4, "turns": 2}]),
               L("종막의 손아귀", "HP 50% 이하일 때 공격력 6.0배 · 받는 피해 35% 경감",
                 conds={"hpBelow": {"pct": 0.5, "mult": 6.0}, "shield": {"pct": 0.35}}),
               hp=1.0, atk=1.06, desc="모든 것의 끝에서 기다리는 자. 이름조차 지워졌다."))


# ---------------------------------------------------------------- 신규 던전 적 캐릭터
# 신규 노멀 10개 + 챌린지 4개의 등장 캐릭터를 던전 정의에서 함께 만든다.
NEW_DUNGEON_SPECS = [
    {"id": "lava", "name": "용암 회랑", "attr": "fire", "tier": 5, "m": 4.6,
     "art": "assets/stage-fire.jpg", "tint": 18,
     "minions": ["잿불 정찰병", "용암 사냥개"], "elite": "홍련 기사",
     "boss": "카르곤", "bossTitle": "용암의 폭군",
     "floors": ["잿불 통로", "용암 낙수", "홍련 검문소", "심열의 다리", "카르곤의 화덕"],
     "desc": "식어 가는 화산 아래, 용암이 흐르는 군용 회랑. 붉은 갑주가 길을 막는다."},
    {"id": "crystal", "name": "수정 궁전", "attr": "water", "tier": 6, "m": 5.4,
     "art": "assets/stage-ice.jpg", "tint": 24,
     "minions": ["수정 정령", "빙벽 파수꾼"], "elite": "청람 기사",
     "boss": "셀레스트", "bossTitle": "수정의 여왕",
     "floors": ["수정 현관", "푸른 예배당", "빙벽 회랑", "파도의 옥좌", "셀레스트의 수정궁"],
     "desc": "바다 밑에서 솟은 수정 궁전. 모든 소리가 얼어붙은 복도가 이어진다."},
    {"id": "ancient", "name": "고대 수림", "attr": "wood", "tier": 7, "m": 6.2,
     "art": "assets/stage-wood.jpg", "tint": 30,
     "minions": ["고목 망령", "가시 사냥꾼"], "elite": "수호 정령",
     "boss": "실바누스", "bossTitle": "고대수의 군주",
     "floors": ["이끼 성문", "고목의 다리", "가시 덩굴길", "정령의 샘", "실바누스의 근원"],
     "desc": "천 년을 자란 수림의 심장. 뿌리가 성벽처럼 솟아 있다."},
    {"id": "cathedral", "name": "성화 대성당", "attr": "light", "tier": 8, "m": 7.0,
     "art": "assets/stage-sky.jpg", "tint": 12,
     "minions": ["성화 사제", "백은 수호병"], "elite": "심판 기사",
     "boss": "루미나엘", "bossTitle": "성화의 대주교",
     "floors": ["성화의 문", "백은 회랑", "찬가의 성전", "심판의 제단", "루미나엘의 성좌"],
     "desc": "꺼지지 않는 성화가 타는 대성당. 성가 소리가 적의 심장을 벼린다."},
    {"id": "shadowkeep", "name": "그림자 성채", "attr": "dark", "tier": 9, "m": 7.8,
     "art": "assets/stage-dark.jpg", "tint": 20,
     "minions": ["그림자 척후", "흑철 수문장"], "elite": "망각 사제",
     "boss": "자하르크", "bossTitle": "성채의 지배자",
     "floors": ["그림자 성문", "흑철 회랑", "망각의 감옥", "무명의 계단", "자하르크의 옥좌"],
     "desc": "빛이 닿지 않는 성채. 이름을 잃은 자들이 복도에 늘어서 있다."},
    {"id": "dragonnest", "name": "화룡의 둥지", "attr": "fire", "tier": 10, "m": 8.6,
     "art": "assets/stage-fire.jpg", "tint": 40, "bossArt": "assets/boss-extreme.jpg",
     "minions": ["화룡 새끼", "용암 비룡"], "elite": "홍룡 기사",
     "boss": "베르미온", "bossTitle": "홍염의 화룡",
     "floors": ["알의 회랑", "불의 계곡", "용의 뼈마당", "심홍의 둥지", "베르미온의 보금자리"],
     "desc": "두 개의 목을 가진 화룡이 잠든 둥지. 알 껍질이 산처럼 쌓여 있다."},
    {"id": "icekingdom", "name": "빙해 왕국", "attr": "water", "tier": 11, "m": 9.4,
     "art": "assets/stage-ice.jpg", "tint": 48,
     "minions": ["빙해 해적", "서릿발 정령"], "elite": "빙갑 기사",
     "boss": "글라시엘", "bossTitle": "빙해의 군왕",
     "floors": ["빙해 항구", "결빙된 왕좌", "서리 법정", "심빙의 회랑", "글라시엘의 빙궁"],
     "desc": "얼어붙은 바다 위에 세워진 왕국. 파도가 유리처럼 서 있다."},
    {"id": "worldtree", "name": "세계수 정원", "attr": "wood", "tier": 12, "m": 10.2,
     "art": "assets/stage-wood.jpg", "tint": 54,
     "minions": ["정원 파수꾼", "이끼 사제"], "elite": "고대 정령",
     "boss": "유그드라", "bossTitle": "세계수의 수호자",
     "floors": ["새싹 정원", "뿌리 미로", "정령의 뜰", "천년의 가지", "유그드라의 수관"],
     "desc": "세계수의 가지가 하늘을 덮는 정원. 잎 하나마다 생명이 깃들어 있다."},
    {"id": "empyrean", "name": "천상 회랑", "attr": "light", "tier": 13, "m": 11.0,
     "art": "assets/stage-sky.jpg", "tint": 34, "bossArt": "assets/boss-descend.jpg",
     "minions": ["성광 창병", "백금 수호자"], "elite": "집행관",
     "boss": "세라피엘", "bossTitle": "천상의 집행관",
     "floors": ["구름 계단", "성광의 회랑", "집행의 문", "백금의 성좌", "세라피엘의 옥좌"],
     "desc": "구름 위로 뻗은 백금 회랑. 심판의 빛이 그림자 하나도 남기지 않는다."},
    {"id": "apocalypse", "name": "종말의 탑", "attr": "dark", "tier": 14, "m": 12.0,
     "art": "assets/stage-dark.jpg", "tint": 42, "bossArt": "assets/boss-eternal.jpg",
     "minions": ["공허 망령", "종말의 사도"], "elite": "무명 기사",
     "boss": "아포칼", "bossTitle": "종말의 군주",
     "floors": ["종말의 문", "공허의 회랑", "별이 꺼진 방", "시계 없는 층", "아포칼의 정점"],
     "desc": "끝을 세는 탑. 층마다 세계의 마지막 장면이 걸려 있다."},
    # ---------------- 고난도 챌린지 던전 (DEF 배율 · 선제공격 · 광폭화 · 자가 회복)
    {"id": "ch-descent", "name": "강림의 시련", "cat": "challenge", "attr": "light",
     "tier": 16, "m": 26.0, "art": "assets/stage-sky.jpg", "tint": 0,
     "bossArt": "assets/boss-descend.jpg", "defMul": 3.0, "enrage": 0.12, "bossHeal": 0.03,
     "minions": ["시련의 수호자", "광휘의 집행자"], "elite": "강림의 전령",
     "boss": "아르케", "bossTitle": "강림자",
     "floors": ["첫 시련", "심판의 계단", "광휘의 시련", "대천사의 문", "강림의 정점"],
     "desc": "하늘에서 내려온 시련. 적 DEF 3배 · 보스 선제공격 · 매 턴 광폭화와 자가 회복."},
    {"id": "ch-extreme", "name": "극한의 시련", "cat": "challenge", "attr": "water",
     "tier": 18, "m": 30.0, "art": "assets/stage-ice.jpg", "tint": 60,
     "bossArt": "assets/boss-extreme.jpg", "defMul": 3.2, "enrage": 0.15, "bossHeal": 0.03,
     "minions": ["극한의 파수꾼", "쌍두의 사냥꾼"], "elite": "빙염 기사",
     "boss": "제르가", "bossTitle": "극한룡",
     "floors": ["극한의 문", "이중 속성의 방", "용의 시련", "제르가의 결계", "극한의 정점"],
     "desc": "얼음과 불이 함께 타오르는 시련. 적 DEF 3.2배 · 3웨이브 · 광폭화 15%."},
    {"id": "ch-inferno", "name": "초지옥", "cat": "challenge", "attr": "fire",
     "tier": 20, "m": 34.0, "art": "assets/stage-fire.jpg", "tint": 66,
     "bossArt": "assets/boss-inferno.jpg", "defMul": 3.6, "enrage": 0.18, "bossHeal": 0.04,
     "minions": ["업화 악마", "지옥 사냥개"], "elite": "초월 기사",
     "boss": "벨제론", "bossTitle": "초지옥왕",
     "floors": ["지옥의 입", "업화의 다리", "초월의 제단", "군주의 옥좌", "초지옥의 심부"],
     "desc": "불꽃이 세계를 태우는 지옥. 적 DEF 3.6배 · 광폭화 18% · 보스 HP 회복."},
    {"id": "ch-eternal", "name": "무한 회랑", "cat": "challenge", "attr": "dark",
     "tier": 22, "m": 38.0, "art": "assets/stage-dark.jpg", "tint": 72,
     "bossArt": "assets/boss-eternal.jpg", "defMul": 4.0, "enrage": 0.20, "bossHeal": 0.04,
     "minions": ["거울의 망령", "시계 파수꾼"], "elite": "무한의 사절",
     "boss": "아이온", "bossTitle": "무한의 주시자",
     "floors": ["무한의 문", "거울의 복도", "시계의 방", "끝나지 않는 계단", "주시자의 방"],
     "desc": "끝나지 않는 회랑. 적 DEF 4배 · 광폭화 20% · 최고 등급 보상."},
]
SPEC_BY_ID = {s["id"]: s for s in NEW_DUNGEON_SPECS}

# 던전 적 유닛 생성 — FOE() 헬퍼 그대로 사용
FOE_SKILL_NAME = {
    "fire": "화염 숨결", "water": "빙결 숨결", "wood": "수림 숨결",
    "light": "성광 숨결", "dark": "심연 숨결",
}
for _spec in NEW_DUNGEON_SPECS:
    _a = _spec["attr"]
    _pool = ART_POOL[_a]
    _ch = _spec.get("cat") == "challenge"
    _spec["foes"] = {"minions": [], "elite": None, "boss": None}
    # (접미사, 이름, 레어리티, 역할, 스킬 배율, 코스트, 일러스트, every)
    _rows = [("min0", _spec["minions"][0], "R", "attacker", 2.6, 8, _pool[7], 4)]
    if not _ch:
        _rows.append(("min1", _spec["minions"][1], "R", "balance", 2.8, 9, _pool[8], 4))
    _rows.append(("elite", _spec["elite"], "SR",
                  "balance" if _a != "dark" else "attacker", 6.0, 14, _pool[6], 3))
    _rows.append(("boss", _spec["boss"], "UR" if _ch else "SSR", "attacker",
                  9.0 if _ch else 10.0, 22, _spec.get("bossArt") or _pool[5],
                  2 if _ch else 3))
    for _suf, _nm, _rar, _role, _hits, _cost, _art, _every in _rows:
        _fid = "%s_%s" % (_spec["id"].replace("-", "_"), _suf)
        _isboss = _suf == "boss"
        UNITS.append(FOE(
            _fid, _nm,
            _spec["bossTitle"] if _isboss else ("던전 수문장" if _suf == "elite" else "던전 잡몹"),
            _a, _rar, _role, _art, _cost,
            FOE_SKILL_NAME[_a] + (" · 광폭" if _ch and _isboss else ""),
            _hits, 3.2 if _ch and _isboss else (2.0 if _suf == "elite" else 2.8),
            every=_every,
            extra={"k": "enhance", "attr": _a, "mult": 1.8, "turns": 2} if (_ch and _isboss) else None,
            desc="%s에 출현하는 적 캐릭터. 클리어하면 낮은 확률로 획득할 수 있다." % _spec["name"],
            tint=clamp_tint(len(_spec["foes"]["minions"]) * 27 + _spec.get("tint", 0))))
        if _suf == "boss":
            _spec["foes"]["boss"] = _fid
        elif _suf == "elite":
            _spec["foes"]["elite"] = _fid
        else:
            _spec["foes"]["minions"].append(_fid)

UNIT_BY_ID = {u["id"]: u for u in UNITS}

# ---------------- 진화 합성 레시피
EVOLUTIONS = {
    "koko": {"to": "koko_x", "gold": 1500,
             "mats": [("rune_fire", 3), ("spirit_fire", 1)], "units": []},
    "lily": {"to": "lily_x", "gold": 1500,
             "mats": [("rune_light", 3), ("spirit_light", 1)], "units": []},
    "kuro": {"to": "kuro_x", "gold": 1500,
             "mats": [("rune_dark", 3), ("spirit_dark", 1)], "units": []},
    "nyarsha": {"to": "nyarsha_x", "gold": 3500,
                "mats": [("rune_water", 4), ("spirit_water", 2), ("seed_water", 1)],
                "units": []},
    "miho": {"to": "miho_x", "gold": 3500,
             "mats": [("rune_wood", 4), ("spirit_wood", 2), ("seed_wood", 1)], "units": []},
    "vega": {"to": "vega_x", "gold": 3500,
             "mats": [("rune_fire", 4), ("spirit_fire", 2), ("seed_fire", 1)], "units": []},
    "kaien": {"to": "kaien_x", "gold": 9000,
              "mats": [("rune_water", 6), ("spirit_water", 3), ("flower_water", 2)],
              "units": [("littlet_water", 1)]},
    "adel": {"to": "adel_x", "gold": 9000,
             "mats": [("rune_light", 6), ("spirit_light", 3), ("flower_light", 2)],
             "units": [("littlet_light", 1)]},
    "selene": {"to": "selene_x", "gold": 9000,
               "mats": [("rune_dark", 6), ("spirit_dark", 3), ("flower_dark", 2)],
               "units": [("littlet_dark", 1)]},
    "roen": {"to": "roen_x", "gold": 9000,
             "mats": [("rune_wood", 6), ("spirit_wood", 3), ("flower_wood", 2)],
             "units": [("littlet_wood", 1)]},
}
EVOLUTIONS.update(EXP_EVOLUTIONS)

for _u in UNITS:
    _ev = EVOLUTIONS.get(_u["id"])
    if _ev:
        _u["evo"] = {"to": _ev["to"], "gold": _ev["gold"],
                     "mats": [{"id": m, "n": n} for m, n in _ev["mats"]],
                     "units": [{"id": u, "n": n} for u, n in _ev["units"]]}

# ================================================================ dungeons
FLOOR_BASE = [
    {"hp": 40000,  "atk": 700,  "exp": 24,  "gold": 200,  "stamina": 4},
    {"hp": 64000,  "atk": 850,  "exp": 36,  "gold": 320,  "stamina": 6},
    {"hp": 96000,  "atk": 1050, "exp": 52,  "gold": 480,  "stamina": 8},
    {"hp": 140000, "atk": 1300, "exp": 72,  "gold": 700,  "stamina": 10},
    {"hp": 200000, "atk": 1700, "exp": 100, "gold": 1000, "stamina": 12},
]

DUNGEONS = [
    {"id": "fire", "name": "화염 신전", "attr": "fire", "tier": 0, "m": 1.0,
     "art": "assets/stage-fire.jpg", "boss": "이그니스", "bossTitle": "타오르는 폭룡",
     "minions": ["불꽃 임프", "용암 도마뱀"], "elite": "화염 골렘",
     "foes": {"minions": ["imp_fire", "lizard_fire"], "elite": "golem_fire", "boss": "ignis"},
     "desc": "무너진 화염 신전. 용암이 흐르는 제단에서 폭룡이 깨어난다.",
     "floors": ["불꽃 회랑", "용암 제단", "홍련의 성화당", "정염의 심부", "이그니스의 옥좌"]},
    {"id": "wood", "name": "고목의 성소", "attr": "wood", "tier": 1, "m": 1.2,
     "art": "assets/stage-wood.jpg", "boss": "아르젠타", "bossTitle": "고목의 여왕",
     "minions": ["이끼 정령", "가시 덩굴"], "elite": "수호 원혼",
     "foes": {"minions": ["moss_wood", "thorn_wood"], "elite": "wraith_wood", "boss": "argentha"},
     "desc": "세계수의 뿌리가 뻗은 옛 성소. 이끼와 룬이 잠든 제단이 열린다.",
     "floors": ["이끼 낀 수로", "고목의 성전", "가시덤불 미궁", "세계수의 뿌리", "아르젠타의 제단"]},
    {"id": "ice", "name": "빙결 심연", "attr": "water", "tier": 2, "m": 1.6,
     "art": "assets/stage-ice.jpg", "boss": "레비아탄", "bossTitle": "얼어붙은 바다뱀",
     "minions": ["서리 정령", "빙하 게"], "elite": "빙결 기사",
     "foes": {"minions": ["sprite_ice", "crab_ice"], "elite": "knight_ice", "boss": "leviathan"},
     "desc": "수정으로 굳은 성당 아래. 얼음 바다에서 거대한 그림자가 솟는다.",
     "floors": ["얼어붙은 회랑", "수정 성당", "심해의 제단", "빙하의 균열", "레비아탄의 수몰궁"]},
    {"id": "dark", "name": "망각의 왕좌", "attr": "dark", "tier": 3, "m": 2.4,
     "art": "assets/stage-dark.jpg", "boss": "발자로크", "bossTitle": "심연의 마왕",
     "minions": ["심연 망령", "흑요석 파수꾼"], "elite": "망각의 기사",
     "foes": {"minions": ["wraith_dark", "obsidian"], "elite": "knight_oblivion", "boss": "valzarok"},
     "desc": "보랏빛 성당의 끝, 흑요석 왕좌에 앉은 마왕이 검을 뽑아 든다.",
     "floors": ["잊힌 회랑", "흑요석 예배당", "그림자 서고", "망각의 계단", "발자로크의 왕좌"]},
    {"id": "sky", "name": "천공의 성역", "attr": "light", "tier": 4, "m": 3.6,
     "art": "assets/stage-sky.jpg", "boss": "아우렐", "bossTitle": "심판의 대천사",
     "minions": ["성광 위스프", "구름 수호자"], "elite": "심판의 집행자",
     "foes": {"minions": ["wisp_light", "cloud_guard"], "elite": "executor", "boss": "aurel"},
     "desc": "구름 위 부서진 성역. 빛의 심판자가 창을 겨눈다.",
     "floors": ["구름다리", "부서진 성가대", "천공의 성문", "심판의 광휘", "아우렐의 옥좌"]},
]
# 신규 노멀 10개 + 챌린지 4개 — 스펙 테이블에서 던전 정의를 만든다.
for _spec in NEW_DUNGEON_SPECS:
    DUNGEONS.append({
        "id": _spec["id"], "name": _spec["name"], "attr": _spec["attr"],
        "tier": _spec["tier"], "m": _spec["m"], "art": _spec["art"],
        "tint": _spec.get("tint", 0),
        "boss": _spec["boss"], "bossTitle": _spec["bossTitle"],
        "minions": list(_spec["minions"]), "elite": _spec["elite"],
        "foes": _spec["foes"], "desc": _spec["desc"], "floors": _spec["floors"],
        "cat": _spec.get("cat", "normal"),
        "defMul": float(_spec.get("defMul", 1.0)),
        "enrage": float(_spec.get("enrage", 0.0)),
        "bossHeal": float(_spec.get("bossHeal", 0.0)),
    })

DUNGEON_BY_ID = {d["id"]: d for d in DUNGEONS}


def drops_for(d, floor):
    a = d["attr"]
    rows = []

    def mat(kind, n, rate=0):
        mid = "%s_%s" % (kind, a)
        rows.append({"k": "mat", "id": mid, "n": n, "rate": rate,
                     "name": MAT_BY_ID[mid]["name"], "attr": a})

    def unit(rate):
        uid = "littlet_%s" % a
        rows.append({"k": "unit", "id": uid, "n": 1, "rate": rate,
                     "name": UNIT_BY_ID[uid]["name"], "attr": a})

    if floor == 1:
        mat("metal", 1)
        mat("rune", 1, 0.35)
    elif floor == 2:
        mat("metal", 1)
        mat("rune", 1, 0.6)
        mat("spirit", 1, 0.15)
    elif floor == 3:
        mat("metal", 2)
        mat("rune", 1, 0.9)
        mat("spirit", 1, 0.4)
        unit(0.12)
    elif floor == 4:
        mat("king", 1)
        mat("rune", 2, 0.9)
        mat("spirit", 1, 0.55)
        mat("seed", 1, 0.35)
        unit(0.2)
    else:
        mat("king", 2)
        mat("spirit", 1)
        mat("rune", 2, 1.0)
        mat("seed", 1, 0.6)
        mat("flower", 1, 0.45)
        unit(0.35)
    return rows


def build_waves(d, floor, hp, atk):
    """웨이브마다 적 캐릭터를 1~3체 배치한다.

    모든 적은 UNITS에 등록된 획득 가능 캐릭터이며, 속성은 캐릭터의 속성을 따른다.
    적은 방어력을 가지고 있어 상성 배수를 곱한 뒤 차감되며, 최소 1 피해는 들어간다.
    보스는 등장하자마자 선제공격을 한다.
    """
    a = d["attr"]
    foes = d.get("foes") or {}
    mins = foes.get("minions") or []
    m0 = mins[0] if mins else None
    m1 = mins[1] if len(mins) > 1 else m0
    elite = foes.get("elite") or m0
    boss = foes.get("boss") or m0

    def foe(uid, ehp, eatk, every, pre=False):
        u = UNIT_BY_ID[uid]
        return {"unit": uid, "name": u["name"], "title": u["title"], "attr": u["attr"],
                "hp": max(1, int(ehp)), "atk": max(1, int(eatk)), "every": every,
                "def": int(max(0, eatk * 0.16 * d.get("defMul", 1.0))), "pre": bool(pre),
                "rage": d.get("enrage", 0.0) if (pre or every <= 3) else 0.0,
                "heal": d.get("bossHeal", 0.0) if pre else 0.0,
                "tint": u.get("tint", 0)}

    def wave(name, title, enemies):
        first = enemies[0]["attr"] if enemies else a
        return {"name": name, "title": title, "attr": first, "enemies": enemies}

    last_floor = len(d["floors"])
    boss_stage = floor == last_floor and (floor >= 5 or d.get("cat") == "special")

    if not boss_stage and floor <= 2:
        w1, w2 = hp * 0.42, hp * 0.58
        return [
            wave("선발대", "적 2체", [
                foe(m0, w1 * 0.58, atk * 0.45, 4),
                foe(m1, w1 * 0.42, atk * 0.42, 5),
            ]),
            wave("정예", "적 2체", [
                foe(m1, w2 * 0.56, atk * 0.55, 4),
                foe(m0, w2 * 0.44, atk * 0.45, 5),
            ]),
        ]
    if d.get("cat") == "challenge" and not boss_stage:
        # 챌린지는 매 층이 3웨이브 · 정예 선제공격
        w1, w2, w3 = hp * 0.30, hp * 0.30, hp * 0.40
        return [
            wave("선발대", "적 2체", [
                foe(m0, w1 * 0.55, atk * 0.30, 4),
                foe(m1, w1 * 0.45, atk * 0.28, 5),
            ]),
            wave("수문장", "적 3체", [
                foe(elite, w2 * 0.50, atk * 0.24, 3, pre=True),
                foe(m0, w2 * 0.25, atk * 0.20, 4),
                foe(m1, w2 * 0.25, atk * 0.20, 5),
            ]),
            wave("정예 돌격", "적 2체", [
                foe(elite, w3 * 0.60, atk * 0.28, 3, pre=True),
                foe(m0, w3 * 0.40, atk * 0.22, 4),
            ]),
        ]
    if not boss_stage:
        w1, w2 = hp * 0.42, hp * 0.58
        return [
            wave("선발대", "적 2체", [
                foe(m0, w1 * 0.58, atk * 0.45, 4),
                foe(m1, w1 * 0.42, atk * 0.42, 5),
            ]),
            wave("수문장", "적 3체", [
                foe(elite, w2 * 0.50, atk * 0.36, 3),
                foe(m0, w2 * 0.25, atk * 0.30, 4),
                foe(m1, w2 * 0.25, atk * 0.30, 5),
            ]),
        ]
    w1, w2, w3 = hp * 0.25, hp * 0.30, hp * 0.45
    return [
        wave("선발대", "적 2체", [
            foe(m0, w1 * 0.55, atk * 0.35, 4),
            foe(m0, w1 * 0.45, atk * 0.35, 5),
        ]),
        wave("수문장", "적 3체", [
            foe(elite, w2 * 0.50, atk * 0.32, 3),
            foe(m0, w2 * 0.25, atk * 0.24, 4),
            foe(m1, w2 * 0.25, atk * 0.24, 5),
        ]),
        wave(boss, d["bossTitle"], [
            foe(boss, w3, atk, 3, pre=True),
        ]),
    ]


def special_drops(kind, floor):
    """스페셜 던전 전용 드랍 테이블 (층마다 속성이 순환)."""
    rows = []

    def mat(kind_, a, n, rate=0):
        mid = "%s_%s" % (kind_, a)
        rows.append({"k": "mat", "id": mid, "n": n, "rate": rate,
                     "name": MAT_BY_ID[mid]["name"], "attr": a})

    def unit(a, rate):
        uid = "littlet_%s" % a
        rows.append({"k": "unit", "id": uid, "n": 1, "rate": rate,
                     "name": UNIT_BY_ID[uid]["name"], "attr": a})

    a = ATTRS[(floor - 1) % len(ATTRS)]
    b = ATTRS[floor % len(ATTRS)]
    if kind == "metal":
        mat("metal", a, 3 + floor)
        mat("metal", b, 2 + floor)
        mat("king", a, floor, 0.2 * floor)
        if floor >= 3:
            mat("king", b, 1, 0.4)
    elif kind == "evo":
        mat("rune", a, 2)
        mat("spirit", a, 1, 0.5)
        mat("rune", b, 1, 0.8)
        if floor >= 2:
            mat("seed", a, 1, 0.35)
        if floor >= 3:
            mat("flower", a, 1, 0.3)
    else:  # littlet
        unit(a, 0.5)
        unit(b, 0.35)
        mat("rune", a, 1, 0.5)
        mat("metal", a, 2)
    return rows


SPECIAL_DUNGEONS = [
    {"id": "sp-metal", "name": "강화 소재 던전", "cat": "special", "attr": "light", "tier": 0, "m": 0.62,
     "stamMul": 0.6, "kind": "metal", "art": "assets/stage-sky.jpg",
     "boss": "아우렐", "bossTitle": "심판의 대천사",
     "minions": ["성광 위스프", "구름 수호자"], "elite": "심판의 집행자",
     "foes": {"minions": ["wisp_light", "cloud_guard"], "elite": "executor", "boss": "aurel"},
     "desc": "성광 무리가 몰려오는 강화 전용 던전. 파워업 합성 재료를 대량으로 얻습니다.",
     "floors": ["은빛 문", "강철 회랑", "황금 제단"]},
    {"id": "sp-evo", "name": "진화 소재 던전", "cat": "special", "attr": "wood", "tier": 0, "m": 0.72,
     "stamMul": 0.75, "kind": "evo", "art": "assets/stage-wood.jpg",
     "boss": "아르젠타", "bossTitle": "고목의 여왕",
     "minions": ["이끼 정령", "가시 덩굴"], "elite": "수호 원혼",
     "foes": {"minions": ["moss_wood", "thorn_wood"], "elite": "wraith_wood", "boss": "argentha"},
     "desc": "진화 룬·정령석·드래곤 시드가 순환 드랍되는 진화 전용 던전.",
     "floors": ["룬의 문", "정령의 제단", "진화의 성소"]},
    {"id": "sp-littlet", "name": "리틀 드래곤 대량 발생", "cat": "special", "attr": "water", "tier": 1, "m": 0.9,
     "stamMul": 0.9, "kind": "littlet", "art": "assets/stage-ice.jpg",
     "boss": "리틀 드래곤 대장", "bossTitle": "무리의 대장",
     "minions": ["리틀 드래곤", "불꽃 리틀 드래곤"], "elite": "빙결 기사",
     "foes": {"minions": ["littlet_water", "littlet_fire"], "elite": "knight_ice", "boss": "littlet_captain"},
     "desc": "리틀 드래곤 5속성이 높은 확률로 등장하는 진화 재료 캐릭터 던전.",
     "floors": ["부화장", "드래곤 둥지", "무리의 알"]},
]
DUNGEONS.extend(SPECIAL_DUNGEONS)
for _d in DUNGEONS:
    _d.setdefault("cat", "normal")


def challenge_drops(d, floor):
    """고난도 챌린지 전용 드랍 — 마법석급 성역 코인 대신 최상위 소재와 보스 유닛."""
    a = d["attr"]
    rows = []
    for kind, n, rate in (("king", 2 + floor, 1.0), ("rune", 3 + floor, 1.0),
                          ("spirit", 2, 0.9), ("seed", 2, 0.7), ("flower", 1, 0.5)):
        mid = "%s_%s" % (kind, a)
        rows.append({"k": "mat", "id": mid, "n": n, "rate": rate,
                     "name": MAT_BY_ID[mid]["name"], "attr": a})
    for uid_ in (d["foes"]["boss"], d["foes"]["elite"]):
        rows.append({"k": "unit", "id": uid_, "n": 1,
                     "rate": 0.03 if uid_ == d["foes"]["boss"] else 0.08,
                     "name": UNIT_BY_ID[uid_]["name"], "attr": UNIT_BY_ID[uid_]["attr"]})
    return rows


def build_stages():
    out = []
    for d in DUNGEONS:
        tier, m = d["tier"], d["m"]
        is_sp = d.get("cat") == "special"
        for i, base in enumerate(FLOOR_BASE[:len(d["floors"])]):
            floor = i + 1
            hp = int(base["hp"] * m)
            atk = int(base["atk"] * (m ** 0.5))
            # 스태미너 상한(28) 안에서만 소모 — 저랭크에서도 입장 가능하게
            stam = min(28, int((base["stamina"] + tier) * d.get("stamMul", 1)) or 2)
            waves = build_waves(d, floor, hp, atk)
            boss_stage = floor == len(d["floors"]) and (floor >= 5 or is_sp)
            foe_units = []
            for w in waves:
                for e in w["enemies"]:
                    if e["unit"] not in foe_units:
                        foe_units.append(e["unit"])
            out.append({
                "id": "%s-%d" % (d["id"], floor), "dungeon": d["id"], "floor": floor,
                "name": d["floors"][i], "attr": d["attr"], "art": d["art"],
                "boss": d["boss"], "bossTitle": d["bossTitle"],
                "stamina": stam,
                "exp": int(base["exp"] * (1 + tier * 0.35)),
                "gold": int(base["gold"] * m * (0.6 if is_sp else 1)),
                "gems": floor + tier * (3 if d.get("cat") == "challenge" else 2),
                "tint": d.get("tint", 0), "defMul": d.get("defMul", 1.0),
                "enrage": d.get("enrage", 0.0), "bossHeal": d.get("bossHeal", 0.0),
                "waves": waves,
                "foeUnits": foe_units,
                "unitDrop": {"chance": (0.25 if boss_stage else 0.15) if d.get("cat") == "normal"
                             else (0.35 if boss_stage else 0.2), "units": foe_units},
                "drops": (special_drops(d["kind"], floor) if is_sp
                          else challenge_drops(d, floor) if d.get("cat") == "challenge"
                          else drops_for(d, floor)),
                "weak": weakness_of(d["attr"]),
                "cat": d.get("cat", "normal"),
            })
    return out


STAGES = build_stages()
STAGE_BY_ID = {s["id"]: s for s in STAGES}
STAGE_BY_DUNGEON = {d["id"]: [s for s in STAGES if s["dungeon"] == d["id"]] for d in DUNGEONS}
for _d in DUNGEONS:
    _d["stages"] = STAGE_BY_DUNGEON[_d["id"]]
    _d["weak"] = weakness_of(_d["attr"])

# ---------------------------------------------------------------- 순차 해금
# 노멀 던전은 목록 순서대로, 각 던전은 1층부터 순서대로 진행한다.
STAGE_ORDER = [s["id"] for d in DUNGEONS for s in d["stages"]]
STAGE_PREV = {sid: (STAGE_ORDER[i - 1] if i else None) for i, sid in enumerate(STAGE_ORDER)}
SPECIAL_GATE = "fire-1"          # 스페셜 던전은 노멀 첫 스테이지를 클리어하면 열린다


def stage_gate(stage):
    """이 스테이지가 잠겨 있을 때 필요한 선행 스테이지 id."""
    if stage.get("cat") == "special":
        return SPECIAL_GATE if stage["floor"] == 1 else "%s-%d" % (stage["dungeon"], stage["floor"] - 1)
    return STAGE_PREV.get(stage["id"])


def unlock_map(cleared_ids):
    """stage id -> 입장 가능 여부. 클리어 기록이 있으면 그 다음 단계까지 자동 해금."""
    out = {}
    for sid in STAGE_ORDER:
        st = STAGE_BY_ID[sid]
        gate = stage_gate(st)
        out[sid] = bool(sid in cleared_ids or gate is None or gate in cleared_ids)
    return out


def cleared_stage_ids(conn, uid):
    return {r["dungeon_id"] for r in
            conn.execute("SELECT dungeon_id FROM clears WHERE uid=? AND clears>0", (uid,))}

# ================================================================ missions etc.
MISSIONS = {
    "daily": [
        {"id": "d_clear", "name": "스테이지 3회 클리어", "type": "clears", "goal": 3,
         "reward": {"gold": 500}, "icon": "sword"},
        {"id": "d_combo", "name": "최대 8콤보 달성", "type": "maxcombo", "goal": 8,
         "reward": {"gems": 2}, "icon": "combo"},
        {"id": "d_orbs", "name": "드롭 120개 해소", "type": "orbs", "goal": 120,
         "reward": {"gold": 700}, "icon": "orb"},
        {"id": "d_pull", "name": "소환 1회", "type": "pulls", "goal": 1,
         "reward": {"gems": 1}, "icon": "gem"},
        {"id": "d_power", "name": "파워업 1회", "type": "powerups", "goal": 1,
         "reward": {"gold": 400}, "icon": "star"},
    ],
    "weekly": [
        {"id": "w_clear", "name": "스테이지 15회 클리어", "type": "clears", "goal": 15,
         "reward": {"gems": 8}, "icon": "sword"},
        {"id": "w_combo", "name": "최대 12콤보 달성", "type": "maxcombo", "goal": 12,
         "reward": {"gems": 6}, "icon": "combo"},
        {"id": "w_score", "name": "한 판 30,000점 달성", "type": "score", "goal": 30000,
         "reward": {"gold": 3000}, "icon": "star"},
        {"id": "w_evolve", "name": "진화 합성 1회", "type": "evolves", "goal": 1,
         "reward": {"gems": 10}, "icon": "gem"},
    ],
}
MISSION_BY_ID = {m["id"]: m for group in MISSIONS.values() for m in group}

CHECKIN = [
    {"day": 1, "gold": 300},
    {"day": 2, "gems": 3},
    {"day": 3, "gold": 800},
    {"day": 4, "gems": 5},
    {"day": 5, "gold": 1500},
    {"day": 6, "gems": 7},
    {"day": 7, "gems": 10, "gold": 2000},
]

RATES = {"R": 70, "SR": 24, "SSR": 6}
BANNERS = [
    {"id": "standard", "name": "성역 소환", "tag": "상시", "pool": "all",
     "rates": {"SSR": 6, "SR": 24, "R": 70}, "cost": 5, "cost10": 45,
     "art": "assets/unit-selene-x.jpg", "pick": "허무의 마녀 셀레네",
     "pickSub": "어둠 속성 · UR 진화 개방",
     "desc": "기본 수호자와 진화체가 모두 등장하는 상시 소환."},
    {"id": "awaken", "name": "각성 소환", "tag": "진화체", "pool": "evolved",
     "rates": {"UR": 3, "SSR": 30, "SR": 67}, "cost": 5, "cost10": 45,
     "art": "assets/unit-kaien-x.jpg", "pick": "극빙의 검성 카이엔",
     "pickSub": "물 속성 · UR 확정 라인업",
     "desc": "진화체 10종만 등장하는 각성 전용 소환. UR 4종이 여기서만 나옵니다."},
]
BANNER_BY_ID = {b["id"]: b for b in BANNERS}


def _refresh_banner_texts():
    """각성 소환 설명의 종 수를 실제 풀에서 계산해 채운다(확장 후에도 어긋나지 않게)."""
    targets = {ev["to"] for ev in EVOLUTIONS.values()}
    evo = [u for u in UNITS if u["id"] in targets and not u.get("enemy")]
    evo_ur = [u for u in evo if u["rarity"] == "UR"]
    BANNERS[1]["desc"] = ("진화체 %d종만 등장하는 각성 전용 소환. UR %d종이 여기서만 나옵니다."
                          % (len(evo), len(evo_ur)))


_refresh_banner_texts()
STARTERS = ["koko", "nyarsha", "miho", "adel", "kuro"]

# ---------------------------------------------------------------- 공지사항
# 게임 첫 기동 시 POPUP_NOTICE_ID 공지가 팝업으로 뜬다. (기타 → 공지사항에서 상시 열람)
NOTICES = [
    {
        "id": "n-20261210-04", "date": "2026-12-10", "cat": "업데이트", "pin": True,
        "title": "대확장 — 도감 250종 · 던전 15개 · 챌린지 4종 · 계정",
        "body": [
            "캐릭터 도감이 250종으로 확장되었습니다. 5속성 × 30종의 신규 계보와 한정 UR 2종(아르카나 · 니힐)이 추가되었습니다.",
            "노멀 던전이 15개(75스테이지)로 늘었고, 이전 던전의 마지막 층을 클리어하면 다음 던전이 열립니다.",
            "고난도 챌린지 던전 4종(강림 · 극한 · 초지옥 · 무한)이 열렸습니다. 적 DEF 3~4배 · 보스 선제공격 · 매 턴 광폭화 · 자가 회복 패턴을 가집니다.",
            "한계돌파 +4를 넘는 중복 획득은 마법석·골드로 환급됩니다. (SSR 마법석 2 + 골드 2,000 / UR 마법석 5 + 골드 5,000)",
            "기타 → 시스템 설정에서 회원가입·로그인으로 각자 계정을 쓸 수 있습니다. 이 기기의 기존 세이브는 로그인하지 않는 한 그대로 유지되고, 가입할 때 「이 기기 세이브 이어받기」를 고르면 그대로 옮겨집니다.",
        ],
        "link": None,
    },
    {
        "id": "n-20261210-05", "date": "2026-12-10", "cat": "안내", "pin": True,
        "title": "한계돌파 단계별 연출 안내",
        "body": [
            "+1 속성 오라 · +2 회전 마법진 · +3 상승 빛 입자 · +4 황금 테두리 광채가 캐릭터 상세·카드·전투에 적용됩니다.",
            "중복 소환·드랍으로 +1씩 오르며 최대 +4까지 공격력·HP·회복력이 10%씩 상승합니다.",
        ],
        "link": None,
    },
    {
        "id": "n-20261210-01", "date": "2026-12-10", "cat": "업데이트", "pin": False,
        "title": "캐릭터 도감 · 일러스트 감상 모드",
        "body": [
            "캐릭터 상세 화면 상단 44%가 전신 일러스트 영역이고, 스탯·리더스킬·액티브 스킬·진화 정보는 아래 패널에 있습니다.",
            "일러스트를 탭하면 화면 가득 감상 모드가 열립니다. 두 번 탭하면 확대, 오른쪽 위 × 로 닫습니다.",
            "캐릭터 탭의 「캐릭터 도감」에서 250종을 도감 번호순으로 볼 수 있고, 미보유 캐릭터는 실루엣으로 표시됩니다.",
        ],
        "link": None,
    },
    {
        "id": "n-20261210-02", "date": "2026-12-10", "cat": "확률", "pin": True,
        "title": "소환 확률 정보 공개 (확률형 아이템 제공 비율)",
        "body": [
            "게임산업진흥에 관한 법률에 따라 소환(확률형 아이템)의 등급별·캐릭터별 제공 확률을 공개합니다.",
            "등급 확률 합계: SSR 6.00% · SR 24.00% · R 70.00% = 100.00%",
            "같은 등급 안에서는 모든 캐릭터가 균등하게 지급됩니다. 등급별 캐릭터 수와 캐릭터별 확률은 소환 화면의 「확률 정보」에 실시간으로 표시됩니다.",
            "10회 소환은 앞 9회가 모두 R일 때 10번째 소환이 SR 이상 1장으로 보정됩니다. 픽업·가중치 보정은 없습니다.",
            "캐릭터별 정확한 확률표는 소환 화면의 「확률 정보」 버튼에서 언제든 확인할 수 있습니다.",
        ],
        "link": "rates",
    },
    {
        "id": "n-20261210-03", "date": "2026-12-10", "cat": "이벤트", "pin": False,
        "title": "7일 출석 · 일일/주간 미션 보상 안내",
        "body": [
            "매일 첫 접속 시 7일 출석 보상을 받을 수 있습니다. 7일째에는 마법석 10개와 골드 2,000을 함께 지급합니다.",
            "일일 미션은 매일 00:00(KST), 주간 미션은 매주 월요일 00:00에 갱신됩니다.",
            "보상은 기타 → 미션 · 출석에서 수령하세요.",
        ],
        "link": None,
    },
    {
        "id": "n-20261209-01", "date": "2026-12-09", "cat": "안내", "pin": False,
        "title": "진화 합성 재료 · 리틀 드래곤 획득처",
        "body": [
            "진화에는 같은 속성의 진화 룬·정령석과 골드가 필요하고, SSR 이상은 리틀 드래곤 1마리가 추가로 필요합니다.",
            "리틀 드래곤 5종(불·물·나무·빛·어둠)은 각 속성 던전 스테이지에서 드랍됩니다.",
            "재료는 상점 → 진화 · 강화 소재에서 속성을 골라 구매할 수도 있습니다.",
        ],
        "link": None,
    },
]
POPUP_NOTICE_ID = "n-20261210-04"

# ---------------------------------------------------------------- 상점
GEM_PACKS = [
    {"id": "g1",  "gems": 1,  "price": 1200,  "label": "마법석 1개",  "bonus": 0},
    {"id": "g6",  "gems": 6,  "price": 6000,  "label": "마법석 6개",  "bonus": 0},
    {"id": "g12", "gems": 12, "price": 11000, "label": "마법석 12개", "bonus": 1},
    {"id": "g30", "gems": 30, "price": 25000, "label": "마법석 30개", "bonus": 4},
    {"id": "g60", "gems": 60, "price": 49000, "label": "마법석 60개", "bonus": 10},
    {"id": "g85", "gems": 85, "price": 69000, "label": "마법석 85개", "bonus": 20},
]
GEM_PACK_BY_ID = {p["id"]: p for p in GEM_PACKS}
FIRST_BONUS = {p["id"]: max(1, p["gems"] // 2) for p in GEM_PACKS}

SHOP = [
    {"id": "stamina", "name": "스태미너 회복", "desc": "스태미너를 최대치까지 회복합니다.",
     "price": {"gems": 1}, "icon": "stamina", "cat": "grow"},
    {"id": "slots", "name": "몬스터 박스 확장", "desc": "보유 슬롯을 5칸 늘립니다.",
     "price": {"gems": 1}, "icon": "box", "cat": "grow"},
    {"id": "rune", "name": "진화 룬 ×2", "desc": "선택한 속성의 진화 룬 2개.",
     "price": {"gems": 1}, "icon": "rune", "attr": True, "cat": "mat"},
    {"id": "spirit", "name": "정령석 ×1", "desc": "선택한 속성의 정령석 1개.",
     "price": {"gems": 2}, "icon": "spirit", "attr": True, "cat": "mat"},
    {"id": "evostarter", "name": "진화 스타터 팩", "desc": "진화 룬 3 · 정령석 2 · 드래곤 시드 1 (선택 속성)",
     "price": {"gems": 3}, "icon": "pack", "attr": True, "cat": "mat"},
    {"id": "enhpack", "name": "강화 소재 팩", "desc": "킹 메탈 드래곤 2마리 (선택 속성)",
     "price": {"gold": 2500}, "icon": "king", "attr": True, "cat": "mat"},
    {"id": "goldx", "name": "골드 교환", "desc": "골드 5,000을 받습니다.",
     "price": {"gems": 1}, "icon": "gold", "cat": "mat"},
]
SHOP_BY_ID = {s["id"]: s for s in SHOP}

# 가상의 라이벌 기록 (명예의 전당)
RIVALS = [
    ("루미나", "빛의 성기사단"), ("발렌", "심연 사냥꾼"), ("세라핌", "천공의 서약"),
    ("카인", "홍염의 용병단"), ("아이리스", "서리꽃 결사"), ("드레이크", "용의 후예"),
    ("노아", "별을 읽는 자"), ("린", "그림자 장막"),
]


def rival_scores(dungeon):
    base = int(31000 * dungeon["m"])
    out = []
    for i, (name, guild) in enumerate(RIVALS):
        out.append({"name": name, "guild": guild,
                    "score": int(base * (1.0 - i * 0.085) + (i * 137) % 911),
                    "combo": max(3, 14 - i), "turns": 12 + i})
    return out


# ================================================================ db
def db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


SCHEMA = """
CREATE TABLE IF NOT EXISTS users(
  uid TEXT PRIMARY KEY, gold INTEGER NOT NULL DEFAULT 0, gems INTEGER NOT NULL DEFAULT 0,
  stamina INTEGER NOT NULL DEFAULT 30, stamina_at TEXT, rank INTEGER NOT NULL DEFAULT 1,
  exp INTEGER NOT NULL DEFAULT 0, slots INTEGER NOT NULL DEFAULT 25, gift INTEGER NOT NULL DEFAULT 0,
  free_day TEXT, checkin_day INTEGER NOT NULL DEFAULT 0, checkin_last TEXT, created TEXT);
CREATE TABLE IF NOT EXISTS owned(
  uid TEXT NOT NULL, unit_id TEXT NOT NULL, level INTEGER NOT NULL DEFAULT 1,
  exp INTEGER NOT NULL DEFAULT 0, plus INTEGER NOT NULL DEFAULT 0,
  locked INTEGER NOT NULL DEFAULT 0, obtained TEXT, PRIMARY KEY(uid, unit_id));
CREATE TABLE IF NOT EXISTS mats(
  uid TEXT NOT NULL, mat_id TEXT NOT NULL, qty INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(uid, mat_id));
CREATE TABLE IF NOT EXISTS party(
  uid TEXT NOT NULL, slot INTEGER NOT NULL, unit_id TEXT NOT NULL,
  PRIMARY KEY(uid, slot));
CREATE TABLE IF NOT EXISTS clears(
  uid TEXT NOT NULL, dungeon_id TEXT NOT NULL, clears INTEGER NOT NULL DEFAULT 0,
  best_score INTEGER NOT NULL DEFAULT 0, best_combo INTEGER NOT NULL DEFAULT 0,
  best_turns INTEGER NOT NULL DEFAULT 0, first_clear TEXT,
  PRIMARY KEY(uid, dungeon_id));
CREATE TABLE IF NOT EXISTS missions(
  uid TEXT NOT NULL, mid TEXT NOT NULL, period TEXT NOT NULL,
  progress REAL NOT NULL DEFAULT 0, claimed INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(uid, mid, period));
CREATE TABLE IF NOT EXISTS runs(
  token TEXT PRIMARY KEY, uid TEXT NOT NULL, stage_id TEXT NOT NULL, ts TEXT, plan TEXT);
CREATE TABLE IF NOT EXISTS purchases(
  uid TEXT, pack TEXT, gems INTEGER, price INTEGER, bonus INTEGER,
  first INTEGER, receipt TEXT, ts TEXT);
CREATE TABLE IF NOT EXISTS firstbuy(uid TEXT, pack TEXT, PRIMARY KEY(uid, pack));
CREATE TABLE IF NOT EXISTS accounts(
  id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY, account_id INTEGER NOT NULL, created_at TEXT, last_seen TEXT,
  device TEXT);
"""

MIGRATE = {
    "users": [("stamina", "INTEGER NOT NULL DEFAULT 30"), ("stamina_at", "TEXT"),
              ("rank", "INTEGER NOT NULL DEFAULT 1"), ("exp", "INTEGER NOT NULL DEFAULT 0"),
              ("slots", "INTEGER NOT NULL DEFAULT 25"), ("gift", "INTEGER NOT NULL DEFAULT 0")],
    "owned": [("level", "INTEGER NOT NULL DEFAULT 1"), ("exp", "INTEGER NOT NULL DEFAULT 0"),
              ("plus", "INTEGER NOT NULL DEFAULT 0"), ("locked", "INTEGER NOT NULL DEFAULT 0")],
    "runs": [("plan", "TEXT")],
    "sessions": [("device", "TEXT")],
}


def init_db():
    conn = db()
    try:
        conn.executescript(SCHEMA)
        for table, cols in MIGRATE.items():
            have = {r[1] for r in conn.execute("PRAGMA table_info(%s)" % table)}
            for name, ddl in cols:
                if name not in have:
                    conn.execute("ALTER TABLE %s ADD COLUMN %s %s" % (table, name, ddl))
        # 예전 한계돌파(lb) → plus 로 옮긴다
        cols = {r[1] for r in conn.execute("PRAGMA table_info(owned)")}
        if "lb" in cols:
            conn.execute("UPDATE owned SET plus=lb WHERE plus=0 AND lb>0")
        conn.commit()
    finally:
        conn.close()


init_db()


# ---------------------------------------------------------------- 계정 / 세션
def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("ascii"), 120000)
    return "pbkdf2$%s$%s" % (salt, dk.hex())


def verify_password(password, stored):
    try:
        _algo, salt, digest = stored.split("$")
    except (ValueError, AttributeError):
        return False
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("ascii"), 120000)
    return hmac.compare_digest(dk.hex(), digest)


def token_of():
    head = request.headers.get("Authorization") or ""
    if head.lower().startswith("bearer "):
        return head[7:].strip()[:200]
    return (request.headers.get("X-Token") or "").strip()[:200] or None


def device_key():
    """미니앱이 붙여 주는 X-User(사람마다 고정) — 세션을 이 사람에게 묶는 열쇠."""
    return (request.headers.get("X-User") or "")[:120]


def account_of(conn, token):
    """토큰이 이 사람(X-User)의 세션이면 계정을, 아니면 None.

    미니앱의 localStorage는 함께 쓰는 모든 사람이 공유하므로, 토큰만 보고 인증하면
    다른 사람이 이 계정으로 들어갈 수 있다. 세션을 X-User에 묶어 그것을 막는다.
    """
    if not token:
        return None
    row = conn.execute(
        "SELECT a.*, s.device AS s_device FROM sessions s "
        "JOIN accounts a ON a.id = s.account_id WHERE s.token = ?",
        (token,)).fetchone()
    if not row:
        return None
    if (row["s_device"] or "") != device_key():
        return None
    return row


def new_session(conn, account_id):
    token = secrets.token_urlsafe(32)
    conn.execute("INSERT INTO sessions(token, account_id, created_at, last_seen, device) "
                 "VALUES(?,?,?,?,?)",
                 (token, account_id, now_iso(), now_iso(), device_key()))
    conn.execute("DELETE FROM sessions WHERE created_at < ?",
                 ((now() - timedelta(days=30)).isoformat(timespec="seconds"),))
    return token


def account_uid(account_id):
    return "a%d" % int(account_id)


def uid_of():
    """로그인 토큰이 있으면 그 계정, 없으면 이 기기의 게스트 세이브(X-User)."""
    tok = token_of()
    if tok:
        conn = db()
        try:
            acc = account_of(conn, tok)
        finally:
            conn.close()
        if acc:
            return account_uid(acc["id"])
    return (request.headers.get("X-User") or "solo")[:120]


USERNAME_RE = re.compile(r"^[a-z0-9_]{3,20}$")


def account_public(acc):
    return {"username": acc["username"], "id": acc["id"], "createdAt": acc["created_at"]}


# ---------------------------------------------------------------- helpers
def ensure_user(conn, uid):
    row = conn.execute("SELECT * FROM users WHERE uid=?", (uid,)).fetchone()
    if row and row["gift"]:
        return row
    if row is None:
        conn.execute(
            "INSERT INTO users(uid, gold, gems, stamina, stamina_at, rank, exp, slots, gift, created) "
            "VALUES(?,?,?,?,?,1,0,?,1,?)",
            (uid, 3000, 20, max_stamina(1), now_iso(), SLOT_BASE, now_iso()))
        for u in STARTERS:
            conn.execute("INSERT OR IGNORE INTO owned(uid, unit_id, level, exp, plus, locked, obtained) "
                         "VALUES(?,?,1,0,0,0,?)", (uid, u, day_key()))
        for i, u in enumerate(STARTERS):
            conn.execute("INSERT OR REPLACE INTO party(uid, slot, unit_id) VALUES(?,?,?)", (uid, i, u))
        grant_starter_mats(conn, uid)
        conn.commit()
    else:
        # 예전 버전에서 넘어온 계정: 새 시스템 초기 재료를 한 번만 준다
        conn.execute("UPDATE users SET gift=1, slots=MAX(slots, ?) WHERE uid=?", (SLOT_BASE, uid))
        grant_starter_mats(conn, uid)
        conn.commit()
    return conn.execute("SELECT * FROM users WHERE uid=?", (uid,)).fetchone()


def grant_starter_mats(conn, uid):
    for a in ATTRS:
        for kind, n in (("metal", 3), ("rune", 3), ("spirit", 2), ("seed", 1)):
            add_mat(conn, uid, "%s_%s" % (kind, a), n, commit=False)


def owned_count(conn, uid):
    return conn.execute("SELECT COUNT(*) c FROM owned WHERE uid=?", (uid,)).fetchone()["c"]


def add_mat(conn, uid, mat_id, n, commit=True):
    conn.execute("INSERT INTO mats(uid, mat_id, qty) VALUES(?,?,?) "
                 "ON CONFLICT(uid, mat_id) DO UPDATE SET qty=qty+?", (uid, mat_id, n, n))
    if commit:
        conn.commit()


def take_mat(conn, uid, mat_id, n):
    row = conn.execute("SELECT qty FROM mats WHERE uid=? AND mat_id=?", (uid, mat_id)).fetchone()
    if not row or row["qty"] < n:
        return False
    conn.execute("UPDATE mats SET qty=qty-? WHERE uid=? AND mat_id=?", (n, uid, mat_id))
    return True


def mats_of(conn, uid):
    return {r["mat_id"]: r["qty"] for r in
            conn.execute("SELECT mat_id, qty FROM mats WHERE uid=? AND qty>0", (uid,))}


def owned_map(conn, uid):
    return {r["unit_id"]: r for r in conn.execute("SELECT * FROM owned WHERE uid=?", (uid,))}


def unit_stats(d, level, plus):
    m = (1 + 0.05 * (level - 1)) * (1 + 0.10 * plus)
    return {"hp": int(round(d["hp"] * m)), "atk": int(round(d["atk"] * m)),
            "rec": int(round(d["rec"] * m)), "cost": d["cost"]}


def feed_exp(d, level, plus):
    return int((80 + 45 * level) * RAR_FEED[d["rarity"]] * (1 + 0.15 * plus))


def sell_gold(d, level):
    return int(SELL_GOLD[d["rarity"]] * (1 + 0.1 * level))


def tick_stamina(conn, uid):
    """3분당 1 자연 회복.  서버가 요청받을 때 계산해 저장한다."""
    u = conn.execute("SELECT * FROM users WHERE uid=?", (uid,)).fetchone()
    mx = max_stamina(u["rank"])
    st = u["stamina"]
    try:
        t0 = datetime.fromisoformat(u["stamina_at"]) if u["stamina_at"] else now()
    except ValueError:
        t0 = now()
    if st >= mx:
        conn.execute("UPDATE users SET stamina_at=? WHERE uid=?", (now_iso(), uid))
        conn.commit()
        return st, mx, 0
    elapsed = (now() - t0).total_seconds()
    gained = int(elapsed // REGEN_SEC)
    if gained > 0:
        st = min(mx, st + gained)
        t0 = t0 + timedelta(seconds=gained * REGEN_SEC)
        if st >= mx:
            t0 = now()
        conn.execute("UPDATE users SET stamina=?, stamina_at=? WHERE uid=?",
                     (st, t0.isoformat(timespec="seconds"), uid))
        conn.commit()
    nxt = 0 if st >= mx else int(max(1, REGEN_SEC - (now() - t0).total_seconds()))
    return st, mx, nxt


def mission_rows(conn, uid):
    periods = {"daily": day_key(), "weekly": week_key()}
    out = {}
    for group, defs in MISSIONS.items():
        for m in defs:
            row = conn.execute(
                "SELECT progress, claimed FROM missions WHERE uid=? AND mid=? AND period=?",
                (uid, m["id"], periods[group])).fetchone()
            out[m["id"]] = {"progress": row["progress"] if row else 0,
                            "claimed": bool(row["claimed"]) if row else False,
                            "group": group, "goal": m["goal"]}
    return out, periods


def bump_mission(conn, uid, mid, period, value, mode="sum"):
    row = conn.execute("SELECT progress FROM missions WHERE uid=? AND mid=? AND period=?",
                       (uid, mid, period)).fetchone()
    cur = row["progress"] if row else 0
    new = cur + value if mode == "sum" else max(cur, value)
    if row:
        conn.execute("UPDATE missions SET progress=? WHERE uid=? AND mid=? AND period=?",
                     (new, uid, mid, period))
    else:
        conn.execute("INSERT INTO missions(uid, mid, period, progress, claimed) VALUES(?,?,?,?,0)",
                     (uid, mid, period, new))


def bump_type(conn, uid, periods, mtype, value, mode="sum"):
    for group, defs in MISSIONS.items():
        for m in defs:
            if m["type"] == mtype:
                bump_mission(conn, uid, m["id"], periods[group], value, mode)


def add_rank_exp(conn, uid, exp):
    u = conn.execute("SELECT * FROM users WHERE uid=?", (uid,)).fetchone()
    rank = u["rank"]
    pool = u["exp"] + exp
    ups = []
    guard = 0
    while pool >= rank_need(rank) and rank < 300 and guard < 100:
        pool -= rank_need(rank)
        rank += 1
        guard += 1
        ups.append({"rank": rank, "staminaMax": max_stamina(rank),
                    "costMax": max_cost(rank), "gems": 1})
    if ups:
        conn.execute("UPDATE users SET rank=?, exp=?, gems=gems+?, stamina=?, stamina_at=? "
                     "WHERE uid=?",
                     (rank, pool, len(ups), max_stamina(rank), now_iso(), uid))
    else:
        conn.execute("UPDATE users SET exp=? WHERE uid=?", (pool, uid))
    return ups


def grant_unit(conn, uid, unit_id, level=1):
    """새 유닛 1마리 지급.

    - 신규: 박스에 추가
    - 중복: 한계돌파 +1 (최대 +4)
    - +4 초과 중복: 마법석·골드로 환급
    - 박스가 가득 찼을 때 신규: 골드로 전환
    반환값 dict: {"new", "plus", "refund": {...}|None, "overflow": bool, "boxFull": bool}
    """
    d = UNIT_BY_ID.get(unit_id)
    if not d:
        return {"new": False, "plus": 0, "refund": None}
    row = conn.execute("SELECT plus FROM owned WHERE uid=? AND unit_id=?",
                       (uid, unit_id)).fetchone()
    if row:
        if row["plus"] < MAX_PLUS:
            conn.execute("UPDATE owned SET plus=plus+1 WHERE uid=? AND unit_id=?", (uid, unit_id))
            return {"new": False, "plus": row["plus"] + 1, "refund": None}
        rf = dict(DUPE_REFUND.get(d["rarity"]) or {})
        conn.execute("UPDATE users SET gold=gold+?, gems=gems+? WHERE uid=?",
                     (rf.get("gold", 0), rf.get("gems", 0), uid))
        return {"new": False, "plus": MAX_PLUS, "refund": rf, "overflow": True}
    slots = conn.execute("SELECT slots FROM users WHERE uid=?", (uid,)).fetchone()["slots"]
    if owned_count(conn, uid) >= slots:
        gold = sell_gold(d, 1) * 2
        conn.execute("UPDATE users SET gold=gold+? WHERE uid=?", (gold, uid))
        return {"new": False, "plus": 0, "refund": {"gold": gold}, "boxFull": True}
    conn.execute("INSERT INTO owned(uid, unit_id, level, exp, plus, locked, obtained) "
                 "VALUES(?,?,?,0,0,0,?)", (uid, unit_id, level, day_key()))
    return {"new": True, "plus": 0, "refund": None}


def evo_ready(ev, mats, owned, gold):
    if not ev:
        return False
    for m in ev["mats"]:
        if mats.get(m["id"], 0) < m["n"]:
            return False
    for u in ev.get("units", []):
        if u["id"] not in owned:
            return False
    return gold >= ev["gold"]


def profile_of(conn, uid):
    u = ensure_user(conn, uid)
    st, mx, nxt = tick_stamina(conn, uid)
    u = conn.execute("SELECT * FROM users WHERE uid=?", (uid,)).fetchone()
    mats = mats_of(conn, uid)
    rows = list(conn.execute("SELECT * FROM owned WHERE uid=?", (uid,)))
    owned_ids = {r["unit_id"] for r in rows}
    units = []
    can_evo = False
    can_power = False
    for r in rows:
        d = UNIT_BY_ID.get(r["unit_id"])
        if not d:
            continue
        s = unit_stats(d, r["level"], r["plus"])
        ev = d.get("evo")
        ready = evo_ready(ev, mats, owned_ids, u["gold"])
        if ready:
            can_evo = True
        units.append({"id": d["id"], "level": r["level"], "exp": r["exp"],
                      "nextExp": level_need(r["level"]), "plus": r["plus"],
                      "locked": bool(r["locked"]), "hp": s["hp"], "atk": s["atk"],
                      "rec": s["rec"], "cost": d["cost"], "levelMax": d["levelMax"],
                      "feedExp": feed_exp(d, r["level"], r["plus"]),
                      "sellGold": sell_gold(d, r["level"]), "evoReady": ready})
    enhance = sum(n for mid, n in mats.items() if MAT_BY_ID.get(mid, {}).get("exp", 0) > 0)
    if enhance > 0 and u["gold"] >= 200:
        can_power = True
    party = [r["unit_id"] for r in
             conn.execute("SELECT unit_id FROM party WHERE uid=? ORDER BY slot", (uid,))]
    clears = {}
    for r in conn.execute("SELECT * FROM clears WHERE uid=?", (uid,)):
        clears[r["dungeon_id"]] = {"clears": r["clears"], "bestScore": r["best_score"],
                                   "bestCombo": r["best_combo"], "bestTurns": r["best_turns"],
                                   "firstClear": bool(r["first_clear"])}
    miss, periods = mission_rows(conn, uid)
    today = day_key()
    mission_dot = u["checkin_last"] != today
    for mid, s in miss.items():
        defn = MISSION_BY_ID.get(mid)
        if defn and not s["claimed"] and s["progress"] >= defn["goal"]:
            mission_dot = True
    return {
        "gold": u["gold"], "gems": u["gems"],
        "rank": u["rank"], "exp": u["exp"], "expNeed": rank_need(u["rank"]),
        "stamina": st, "staminaMax": mx, "nextRegenIn": nxt, "regenSec": REGEN_SEC,
        "cost": sum(UNIT_BY_ID[p]["cost"] for p in party if p in UNIT_BY_ID),
        "costMax": max_cost(u["rank"]),
        "slots": u["slots"], "slotsUsed": len(rows), "slotsMax": SLOT_MAX,
        "units": units, "materials": mats, "party": party, "clears": clears,
        "missions": miss, "periods": periods,
        "freePull": u["free_day"] != today,
        "checkin": {"day": u["checkin_day"], "last": u["checkin_last"],
                    "canClaim": u["checkin_last"] != today, "rewards": CHECKIN},
        "badges": {"mission": bool(mission_dot), "gacha": u["free_day"] != today,
                   "character": bool(can_evo or can_power)},
        "firstBuys": [r["pack"] for r in
                      conn.execute("SELECT pack FROM firstbuy WHERE uid=?", (uid,))],
        "canEvolve": can_evo, "canPower": can_power,
        "unlocked": unlock_map(cleared_stage_ids(conn, uid)),
    }


def battle_party(conn, uid, ids):
    rows = owned_map(conn, uid)
    out = []
    for uid_ in ids:
        d = UNIT_BY_ID.get(uid_)
        r = rows.get(uid_)
        if not d or not r:
            continue
        s = unit_stats(d, r["level"], r["plus"])
        out.append({"id": d["id"], "name": d["name"], "title": d["title"], "attr": d["attr"],
                    "rarity": d["rarity"], "role": d["role"], "roleKo": d["roleKo"],
                    "art": d["art"], "hp": s["hp"], "atk": s["atk"], "rec": s["rec"],
                    "skill": d["skill"], "leader": d["leader"], "passive": d.get("passive"),
                    "level": r["level"], "plus": r["plus"]})
    return out


# ================================================================ routes
def slim_unit(u):
    """화면 표시에 필요한 만큼만 남긴 유닛 정보(응답 64KB 제한)."""
    sk = u.get("skill") or {}
    ld = u.get("leader") or {}
    out = {"id": u["id"], "name": u["name"], "title": u["title"], "attr": u["attr"],
           "rarity": u["rarity"], "role": u["role"], "roleKo": u["roleKo"],
           "cost": u["cost"], "art": u["art"], "hp": u["hp"], "atk": u["atk"],
           "rec": u["rec"], "levelMax": u["levelMax"], "enemy": bool(u.get("enemy")),
           "passive": u.get("passive"),
           "skill": {"name": sk.get("name"), "cat": sk.get("cat"),
                     "desc": sk.get("desc"), "cd": sk.get("cd")},
           "leader": {"name": ld.get("name"), "desc": ld.get("desc")}}
    if u.get("evo"):
        out["evo"] = u["evo"]
    return out


def slim_stage(s):
    """스테이지 목록용. 웨이브 상세는 입장 응답에서 받는다."""
    return {"id": s["id"], "dungeon": s["dungeon"], "floor": s["floor"], "name": s["name"],
            "attr": s["attr"], "art": s["art"], "boss": s["boss"], "bossTitle": s["bossTitle"],
            "stamina": s["stamina"], "exp": s["exp"], "gold": s["gold"], "gems": s["gems"],
            "cat": s.get("cat", "normal"), "weak": s.get("weak"),
            "tint": s.get("tint", 0), "defMul": s.get("defMul", 1.0),
            "enrage": s.get("enrage", 0.0), "bossHeal": s.get("bossHeal", 0.0),
            "unitDrop": s.get("unitDrop"),
            "waveNames": [w.get("name") for w in (s.get("waves") or [])],
            "drops": [{k: d.get(k) for k in ("k", "id", "n", "rate") if k in d}
                      for d in s.get("drops") or []]}


def slim_dungeons():
    """던전 목록 + 스테이지 '요약'(id·이름·층).  상세는 /api/stages에서 받는다."""
    out = []
    for d in DUNGEONS:
        x = {k: d.get(k) for k in ("id", "name", "attr", "tier", "art", "boss", "bossTitle",
                                   "desc", "cat", "weak", "tint", "defMul", "enrage", "bossHeal")}
        x["stageCount"] = len(d.get("stages") or [])
        x["stages"] = [{"id": s["id"], "name": s["name"], "floor": s["floor"],
                        "dungeon": s["dungeon"]}
                       for s in d.get("stages") or []]
        out.append(x)
    return out


def build_unit_index():
    """도감 250종 마스터 인덱스 — 반복되는 스킬·리더·각성·설명은 사전으로 한 번만 보낸다.

    /api/load(64KB)에는 담지 않고 /api/units로 따로 내려준다.  페이지는 시작할 때
    이 인덱스를 받아 hydrateUnits()로 펼쳐 쓴다.
    """
    sk, ld, pv, ds = [], [], [], []

    def reg(lib, obj):
        for i, x in enumerate(lib):
            if x == obj:
                return i
        lib.append(obj)
        return len(lib) - 1

    rows, evos = [], {}
    for u in UNITS:
        rows.append([u["id"], u["name"], u["title"], u["attr"], u["rarity"], u["role"],
                     u["cost"], u["art"],
                     reg(sk, {"name": u["skill"]["name"], "cat": u["skill"]["cat"],
                              "desc": u["skill"]["desc"], "cd": u["skill"]["cd"]}),
                     reg(ld, {"name": u["leader"]["name"], "desc": u["leader"]["desc"]}),
                     reg(pv, u.get("passive") or {}),
                     u["hp"], u["atk"], u["rec"], 1 if u.get("enemy") else 0,
                     u.get("tint", 0)])
        if u.get("evo"):
            evos[u["id"]] = {"t": u["evo"]["to"], "g": u["evo"]["gold"],
                             "m": [[m["id"], m["n"]] for m in u["evo"]["mats"]],
                             "u": [[m["id"], m["n"]] for m in u["evo"].get("units") or []]}
    # 설명문(desc)은 화면에 쓰지 않으므로 인덱스에서 뺀다(응답 용량 절약).
    return {"count": len(rows), "skills": sk, "leaders": ld, "passives": pv,
            "units": rows, "evos": evos}


UNIT_INDEX = build_unit_index()


@app.get("/api/units")
def units_index():
    return jsonify(ok=True, **UNIT_INDEX)


@app.get("/api/stages")
def stages_of():
    d = DUNGEON_BY_ID.get(request.args.get("dungeon") or "")
    if not d:
        return jsonify(ok=False, error="알 수 없는 던전입니다."), 400
    return jsonify(ok=True, dungeon=d["id"],
                   stages=[slim_stage(s) for s in d.get("stages") or []])


@app.get("/api/load")
def load():
    return jsonify(
        game="아르카나 사가", version=5,
        units=[], unitsApi="units", unitCount=len(UNITS),
        materials=MATERIALS, dungeons=slim_dungeons(),
        notices=NOTICES, popupNotice=POPUP_NOTICE_ID, today=day_key(),
        banners=[{k: b[k] for k in ("id", "name", "tag", "desc", "pick", "pickSub", "art",
                                   "cost", "cost10", "rates", "pool")} for b in BANNERS],
        missions=MISSIONS, rates=RATES,
        gachaCost={"single": GACHA_COST, "ten": GACHA10_COST},
        checkin=CHECKIN, starters=STARTERS,
        attrs=ATTRS, attrKo=ATTR_KO, aff=AFF,
        roles=ROLE, roleKo=ROLE_KO,
        shop=SHOP, gemPacks=GEM_PACKS, firstBonus=FIRST_BONUS,
        const={"regenSec": REGEN_SEC, "slotBase": SLOT_BASE, "slotStep": SLOT_STEP,
               "slotMax": SLOT_MAX, "levelMax": LEVEL_MAX, "rarityOrder": RAR_ORDER},
    )


def adopt_guest_save(conn, guest_uid, uid):
    """이 기기의 게스트 세이브를 계정으로 이어받는다 (계정에 데이터가 없을 때만)."""
    guest_uid = (guest_uid or "")[:120]
    if not guest_uid or guest_uid == uid:
        return False
    if conn.execute("SELECT 1 FROM users WHERE uid=?", (uid,)).fetchone():
        return False
    row = conn.execute("SELECT * FROM users WHERE uid=?", (guest_uid,)).fetchone()
    if not row:
        return False
    cols = list(row.keys())
    vals = [uid if c == "uid" else row[c] for c in cols]
    conn.execute("INSERT OR REPLACE INTO users(%s) VALUES(%s)"
                 % (",".join(cols), ",".join("?" * len(cols))), tuple(vals))
    for table in ("owned", "mats", "party", "clears", "missions", "firstbuy"):
        tcols = [r[1] for r in conn.execute("PRAGMA table_info(%s)" % table)]
        sel = ",".join("?" if c == "uid" else c for c in tcols)
        conn.execute("INSERT OR REPLACE INTO %s(%s) SELECT %s FROM %s WHERE uid=?"
                     % (table, ",".join(tcols), sel, table), (uid, guest_uid))
    party_rows = [r["unit_id"] for r in
                  conn.execute("SELECT unit_id FROM party WHERE uid=? ORDER BY slot", (uid,))]
    if not party_rows:
        first = conn.execute("SELECT unit_id FROM owned WHERE uid=? ORDER BY rowid LIMIT 5",
                             (uid,)).fetchall()
        for i, r in enumerate(first):
            conn.execute("INSERT OR REPLACE INTO party(uid, slot, unit_id) VALUES(?,?,?)",
                         (uid, i, r["unit_id"]))
    return True


@app.post("/api/auth/register")
def auth_register():
    """회원가입 — 성공하면 바로 세션 토큰을 준다. adopt=true 면 이 기기 세이브를 이어받는다."""
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip().lower()
    pw = data.get("password") or ""
    if not USERNAME_RE.match(username):
        return jsonify(ok=False, error="아이디는 영문 소문자·숫자·밑줄 3~20자로 정해 주세요."), 400
    if len(pw) < 6:
        return jsonify(ok=False, error="비밀번호는 6자 이상으로 정해 주세요."), 400
    conn = db()
    try:
        if conn.execute("SELECT 1 FROM accounts WHERE username=?", (username,)).fetchone():
            return jsonify(ok=False, error="이미 사용 중인 아이디입니다."), 400
        conn.execute("INSERT INTO accounts(username, password_hash, created_at) VALUES(?,?,?)",
                     (username, hash_password(pw), now_iso()))
        acc = conn.execute("SELECT * FROM accounts WHERE username=?", (username,)).fetchone()
        uid = account_uid(acc["id"])
        adopted = False
        if data.get("adopt"):
            adopted = adopt_guest_save(conn, request.headers.get("X-User"), uid)
        ensure_user(conn, uid)
        token = new_session(conn, acc["id"])
        conn.commit()
        return jsonify(ok=True, token=token, account=account_public(acc), adopted=adopted,
                       profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/auth/login")
def auth_login():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip().lower()
    pw = data.get("password") or ""
    conn = db()
    try:
        acc = conn.execute("SELECT * FROM accounts WHERE username=?", (username,)).fetchone()
        if not acc or not verify_password(pw, acc["password_hash"]):
            return jsonify(ok=False, error="아이디 또는 비밀번호가 맞지 않습니다."), 400
        uid = account_uid(acc["id"])
        adopted = False
        if data.get("adopt"):
            adopted = adopt_guest_save(conn, request.headers.get("X-User"), uid)
        ensure_user(conn, uid)
        token = new_session(conn, acc["id"])
        conn.commit()
        return jsonify(ok=True, token=token, account=account_public(acc), adopted=adopted,
                       profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.get("/api/auth/me")
def auth_me():
    conn = db()
    try:
        tok = token_of()
        acc = account_of(conn, tok)
        if not acc:
            return jsonify(ok=True, account=None, mode="guest")
        conn.execute("UPDATE sessions SET last_seen=? WHERE token=?", (now_iso(), tok))
        conn.commit()
        return jsonify(ok=True, account=account_public(acc), mode="account")
    finally:
        conn.close()


@app.post("/api/auth/logout")
def auth_logout():
    conn = db()
    try:
        tok = token_of()
        if tok:
            conn.execute("DELETE FROM sessions WHERE token=?", (tok,))
            conn.commit()
        return jsonify(ok=True)
    finally:
        conn.close()


@app.post("/api/auth/adopt")
def auth_adopt():
    """로그인한 계정으로 이 기기의 게스트 세이브를 가져온다."""
    conn = db()
    try:
        acc = account_of(conn, token_of())
        if not acc:
            return jsonify(ok=False, error="로그인이 필요합니다."), 400
        uid = account_uid(acc["id"])
        done = adopt_guest_save(conn, request.headers.get("X-User"), uid)
        if done:
            ensure_user(conn, uid)
        conn.commit()
        return jsonify(ok=True, adopted=done,
                       error=None if done else "옮길 세이브가 없거나 계정에 이미 데이터가 있습니다.",
                       profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.get("/api/profile")
def profile():
    conn = db()
    try:
        return jsonify(profile_of(conn, uid_of()))
    finally:
        conn.close()


@app.post("/api/party")
def set_party():
    data = request.get_json(silent=True) or {}
    slots = data.get("slots") or []
    conn = db()
    try:
        uid = uid_of()
        u = ensure_user(conn, uid)
        owned = {r["unit_id"] for r in conn.execute("SELECT unit_id FROM owned WHERE uid=?", (uid,))}
        seen = []
        for s in slots[:5]:
            if not s:
                continue
            if s not in owned:
                return jsonify(ok=False, error="보유하지 않은 유닛입니다."), 400
            if s in seen:
                return jsonify(ok=False, error="같은 유닛을 두 번 편성할 수 없습니다."), 400
            seen.append(s)
        if not seen:
            return jsonify(ok=False, error="팀이 비어 있습니다."), 400
        cost = sum(UNIT_BY_ID[s]["cost"] for s in seen)
        cmax = max_cost(u["rank"])
        if cost > cmax:
            return jsonify(ok=False, error="팀 코스트가 부족합니다. (%d/%d)" % (cost, cmax)), 400
        conn.execute("DELETE FROM party WHERE uid=?", (uid,))
        for i, s in enumerate(slots[:5]):
            if s:
                conn.execute("INSERT INTO party(uid, slot, unit_id) VALUES(?,?,?)", (uid, i, s))
        conn.commit()
        return jsonify(ok=True, profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/stage/enter")
def stage_enter():
    data = request.get_json(silent=True) or {}
    stage = STAGE_BY_ID.get(data.get("stageId"))
    if not stage:
        return jsonify(ok=False, error="알 수 없는 스테이지입니다."), 400
    conn = db()
    try:
        uid = uid_of()
        u = ensure_user(conn, uid)
        if not unlock_map(cleared_stage_ids(conn, uid)).get(stage["id"], False):
            gate = stage_gate(stage)
            gname = STAGE_BY_ID[gate]["name"] if gate in STAGE_BY_ID else "이전 스테이지"
            return jsonify(ok=False, error="『%s』 스테이지를 먼저 클리어해야 입장할 수 있습니다." % gname,
                           locked=True, gate=gate, profile=profile_of(conn, uid)), 400
        st, mx, nxt = tick_stamina(conn, uid)
        if st < stage["stamina"]:
            return jsonify(ok=False, error="스태미너가 부족합니다.", needStamina=True,
                           stamina=st, staminaMax=mx, nextRegenIn=nxt,
                           profile=profile_of(conn, uid)), 400
        party = [r["unit_id"] for r in
                 conn.execute("SELECT unit_id FROM party WHERE uid=? ORDER BY slot", (uid,))]
        if not party:
            return jsonify(ok=False, error="먼저 팀을 편성하세요."), 400
        cost = sum(UNIT_BY_ID[p]["cost"] for p in party if p in UNIT_BY_ID)
        cmax = max_cost(u["rank"])
        if cost > cmax:
            return jsonify(ok=False, error="팀 코스트가 부족합니다. (%d/%d)" % (cost, cmax),
                           profile=profile_of(conn, uid)), 400
        if owned_count(conn, uid) >= u["slots"]:
            return jsonify(ok=False, error="몬스터 박스가 가득 찼습니다.", needSlots=True,
                           slots=u["slots"], profile=profile_of(conn, uid)), 400
        anchor = now_iso() if st >= mx else (u["stamina_at"] or now_iso())
        conn.execute("UPDATE users SET stamina=?, stamina_at=? WHERE uid=?",
                     (st - stage["stamina"], anchor, uid))
        token = uuid.uuid4().hex
        plan = roll_drop_plan(stage)
        conn.execute("INSERT INTO runs(token, uid, stage_id, ts, plan) VALUES(?,?,?,?,?)",
                     (token, uid, stage["id"], now_iso(), json.dumps(plan)))
        conn.execute("DELETE FROM runs WHERE ts < ?",
                     ((now() - timedelta(hours=6)).isoformat(timespec="seconds"),))
        conn.commit()
        units = battle_party(conn, uid, party)
        return jsonify(ok=True, token=token, stage=stage, units=units, plan=plan,
                       leader=units[0]["leader"] if units else None,
                       profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/battle/finish")
def battle_finish():
    data = request.get_json(silent=True) or {}
    conn = db()
    try:
        uid = uid_of()
        ensure_user(conn, uid)
        run = conn.execute("SELECT * FROM runs WHERE uid=? AND token=?",
                           (uid, str(data.get("token") or ""))).fetchone()
        if not run:
            return jsonify(ok=False, error="전투 기록을 찾을 수 없습니다."), 400
        conn.execute("DELETE FROM runs WHERE token=?", (run["token"],))
        stage = STAGE_BY_ID.get(run["stage_id"])
        if not stage:
            return jsonify(ok=False, error="알 수 없는 스테이지입니다."), 400
        if not data.get("win"):
            conn.commit()
            return jsonify(ok=True, win=False, profile=profile_of(conn, uid))
        try:
            score = max(0, min(3_000_000, int(data.get("score", 0))))
            combo = max(0, min(200, int(data.get("maxCombo", 0))))
            turns = max(1, min(999, int(data.get("turns", 1))))
            orbs = max(0, min(9999, int(data.get("orbs", 0))))
        except (TypeError, ValueError):
            return jsonify(ok=False, error="잘못된 결과입니다."), 400
        row = conn.execute("SELECT * FROM clears WHERE uid=? AND dungeon_id=?",
                           (uid, stage["id"])).fetchone()
        first = row is None or not row["first_clear"]
        gold = stage["gold"] + min(1500, score // 40)
        gems = stage["gems"] if first else 0
        exp = stage["exp"] + min(40, score // 1200)
        conn.execute("UPDATE users SET gold=gold+?, gems=gems+? WHERE uid=?",
                     (gold, gems, uid))
        if row:
            conn.execute(
                "UPDATE clears SET clears=clears+1, best_score=MAX(best_score,?), "
                "best_combo=MAX(best_combo,?), best_turns=CASE WHEN best_turns=0 THEN ? "
                "ELSE MIN(best_turns,?) END, first_clear=COALESCE(first_clear,?) "
                "WHERE uid=? AND dungeon_id=?",
                (score, combo, turns, turns, day_key(), uid, stage["id"]))
        else:
            conn.execute("INSERT INTO clears(uid, dungeon_id, clears, best_score, best_combo, "
                         "best_turns, first_clear) VALUES(?,?,1,?,?,?,?)",
                         (uid, stage["id"], score, combo, turns, day_key()))
        drops = grant_drops(conn, uid, stage)
        battle_picks = grant_battle_plan(conn, uid, run)
        unit_drops = roll_clear_unit(conn, uid, stage)
        _, periods = mission_rows(conn, uid)
        bump_type(conn, uid, periods, "clears", 1)
        bump_type(conn, uid, periods, "maxcombo", combo, "max")
        bump_type(conn, uid, periods, "score", score, "max")
        bump_type(conn, uid, periods, "orbs", orbs)
        ups = add_rank_exp(conn, uid, exp)
        conn.commit()
        return jsonify(ok=True, win=True, firstClear=first, score=score,
                       rewards={"gold": gold, "gems": gems, "exp": exp,
                                "drops": drops + battle_picks,
                                "unitDrops": unit_drops,
                                "unitDropChance": (stage.get("unitDrop") or {}).get("chance", 0)},
                       rankUps=ups, profile=profile_of(conn, uid))
    finally:
        conn.close()


def grant_drops(conn, uid, stage):
    rng = random.SystemRandom()
    out = []
    for d in stage["drops"]:
        rate = d.get("rate") or 0
        if rate and rng.random() > rate:
            continue
        if d["k"] == "mat":
            add_mat(conn, uid, d["id"], d["n"], commit=False)
            out.append({"k": "mat", "id": d["id"], "name": d["name"], "n": d["n"],
                        "attr": d["attr"]})
        else:
            got = 0
            rf = {}
            for _ in range(d["n"]):
                res = grant_unit(conn, uid, d["id"])
                got += 1 if res.get("new") else 0
                for k, v in (res.get("refund") or {}).items():
                    rf[k] = rf.get(k, 0) + v
            if got:
                out.append({"k": "unit", "id": d["id"], "name": d["name"], "n": got,
                            "attr": d["attr"]})
            if rf:
                out.append({"k": "refund", "id": d["id"], "name": d["name"], "refund": rf,
                            "n": 1, "attr": d["attr"]})
    return out


EGG_RATE = {"minion": 0.07, "elite": 0.16, "boss": 0.28}
BOX_RATE = 0.22


def roll_drop_plan(stage):
    """전투 중 쓰러뜨린 적이 떨어뜨릴 알/상자를 입장 시점에 미리 굴려 둔다.

    알은 스테이지당 최대 1개, 상자는 최대 2개.
    """
    rng = random.SystemRandom()
    items = []
    egg_used = False
    boxes = 0
    for wi, w in enumerate(stage.get("waves") or []):
        foes = w.get("enemies") or []
        for ei, e in enumerate(foes):
            uid_ = e.get("unit")
            if not uid_:
                continue
            kind = "boss" if (len(foes) == 1 and e.get("pre")) else ("elite" if e.get("every", 4) <= 3 else "minion")
            if not egg_used and rng.random() < EGG_RATE[kind]:
                egg_used = True
                items.append({"w": wi, "e": ei, "k": "egg", "id": uid_})
                continue
            if boxes < 2 and rng.random() < BOX_RATE:
                boxes += 1
                mid = "%s_%s" % (rng.choice(["metal", "rune", "spirit"]), stage["attr"])
                items.append({"w": wi, "e": ei, "k": "box", "id": mid, "n": 1})
    return {"items": items}


def grant_battle_plan(conn, uid, run):
    """전투 중에 떨어진 알·상자를 개봉해 지급한다."""
    out = []
    try:
        plan = json.loads(run["plan"] or "{}")
    except (TypeError, ValueError, IndexError):
        plan = {}
    for it in plan.get("items") or []:
        if it.get("k") == "egg":
            d = UNIT_BY_ID.get(it.get("id"))
            if not d:
                continue
            had = bool(conn.execute("SELECT 1 FROM owned WHERE uid=? AND unit_id=?",
                                    (uid, d["id"])).fetchone())
            res = grant_unit(conn, uid, d["id"])
            if res.get("new"):
                out.append({"k": "unit", "id": d["id"], "name": d["name"], "attr": d["attr"],
                            "rarity": d["rarity"], "art": d["art"], "n": 1,
                            "new": True, "src": "egg"})
            elif res.get("overflow"):
                out.append({"k": "refund", "id": d["id"], "name": d["name"], "attr": d["attr"],
                            "rarity": d["rarity"], "refund": res.get("refund"), "n": 1,
                            "src": "egg"})
            elif had:
                out.append({"k": "plus", "id": d["id"], "name": d["name"], "attr": d["attr"],
                            "n": 1, "plus": res.get("plus"), "src": "egg"})
            else:
                out.append({"k": "gold", "id": d["id"], "name": d["name"], "attr": d["attr"],
                            "n": (res.get("refund") or {}).get("gold", 0), "src": "egg"})
        else:
            m = MAT_BY_ID.get(it.get("id"))
            if not m:
                continue
            n = max(1, int(it.get("n") or 1))
            add_mat(conn, uid, m["id"], n, commit=False)
            out.append({"k": "mat", "id": m["id"], "name": m["name"], "attr": m["attr"],
                        "n": n, "src": "box"})
    return out


def roll_clear_unit(conn, uid, stage):
    """스테이지에 출현한 적 캐릭터 중 1종을 낮은 확률로 드랍한다."""
    info = stage.get("unitDrop") or {}
    rate = info.get("chance") or 0
    pool = [u for u in (info.get("units") or []) if u in UNIT_BY_ID]
    if not rate or not pool:
        return []
    rng = random.SystemRandom()
    if rng.random() > rate:
        return []
    uid_ = rng.choice(pool)
    d = UNIT_BY_ID[uid_]
    had = bool(conn.execute("SELECT 1 FROM owned WHERE uid=? AND unit_id=?", (uid, uid_)).fetchone())
    res = grant_unit(conn, uid, uid_)
    entry = {"k": "unit", "id": uid_, "name": d["name"], "attr": d["attr"],
             "rarity": d["rarity"], "art": d["art"], "n": 1,
             "new": bool(res.get("new")), "dupe": had and not res.get("new"),
             "plus": res.get("plus"), "src": "clear"}
    if res.get("overflow"):
        entry["refund"] = res.get("refund")
        entry["overflow"] = True
    elif res.get("boxFull"):
        entry["boxFull"] = True
    return [entry]


@app.post("/api/powerup")
def powerup():
    data = request.get_json(silent=True) or {}
    base = data.get("base")
    mat_ids = [m for m in (data.get("mats") or []) if m][:5]
    unit_ids = [u for u in (data.get("units") or []) if u][:5]
    conn = db()
    try:
        uid = uid_of()
        u = ensure_user(conn, uid)
        bdef = UNIT_BY_ID.get(base)
        brow = conn.execute("SELECT * FROM owned WHERE uid=? AND unit_id=?", (uid, base)).fetchone()
        if not bdef or not brow:
            return jsonify(ok=False, error="베이스 유닛을 선택하세요."), 400
        if not mat_ids and not unit_ids:
            return jsonify(ok=False, error="강화 재료를 1개 이상 선택하세요."), 400
        if brow["level"] >= bdef["levelMax"] and not unit_ids:
            return jsonify(ok=False, error="이미 최대 레벨입니다."), 400
        # 재료 검증
        need = {}
        total = 0
        for mid in mat_ids:
            m = MAT_BY_ID.get(mid)
            if not m or m["exp"] <= 0:
                return jsonify(ok=False, error="강화에 쓸 수 없는 재료입니다."), 400
            need[mid] = need.get(mid, 0) + 1
        for mid, n in need.items():
            row = conn.execute("SELECT qty FROM mats WHERE uid=? AND mat_id=?", (uid, mid)).fetchone()
            if not row or row["qty"] < n:
                return jsonify(ok=False, error="재료가 부족합니다."), 400
            total += MAT_BY_ID[mid]["exp"] * n * (1.5 if MAT_BY_ID[mid]["attr"] == bdef["attr"] else 1.0)
        party = {r["unit_id"] for r in conn.execute("SELECT unit_id FROM party WHERE uid=?", (uid,))}
        fodders = []
        for uu in unit_ids:
            if uu == base:
                return jsonify(ok=False, error="베이스 유닛은 재료로 쓸 수 없습니다."), 400
            if uu in fodders:
                return jsonify(ok=False, error="같은 재료를 두 번 넣을 수 없습니다."), 400
            r = conn.execute("SELECT * FROM owned WHERE uid=? AND unit_id=?", (uid, uu)).fetchone()
            d = UNIT_BY_ID.get(uu)
            if not r or not d:
                return jsonify(ok=False, error="보유하지 않은 유닛입니다."), 400
            if r["locked"]:
                return jsonify(ok=False, error="잠긴 유닛은 재료로 쓸 수 없습니다."), 400
            if uu in party:
                return jsonify(ok=False, error="편성 중인 유닛은 재료로 쓸 수 없습니다."), 400
            if len([x for x in conn.execute("SELECT unit_id FROM owned WHERE uid=?", (uid,))]) <= 1:
                return jsonify(ok=False, error="마지막 유닛은 사용할 수 없습니다."), 400
            fodders.append((uu, r, d))
            total += feed_exp(d, r["level"], r["plus"]) * (1.5 if d["attr"] == bdef["attr"] else 1.0)
        total = int(total)
        cost_gold = int(total * 0.5)
        if u["gold"] < cost_gold:
            return jsonify(ok=False, error="골드가 부족합니다. (필요 %d)" % cost_gold), 400
        # 적용
        for mid, n in need.items():
            take_mat(conn, uid, mid, n)
        for uu, r, d in fodders:
            conn.execute("DELETE FROM owned WHERE uid=? AND unit_id=?", (uid, uu))
        level, exp = brow["level"], brow["exp"] + total
        before = unit_stats(bdef, level, brow["plus"])
        ups = []
        while level < bdef["levelMax"] and exp >= level_need(level):
            exp -= level_need(level)
            level += 1
            ups.append(level)
        if level >= bdef["levelMax"]:
            exp = 0
        conn.execute("UPDATE owned SET level=?, exp=? WHERE uid=? AND unit_id=?",
                     (level, exp, uid, base))
        conn.execute("UPDATE users SET gold=gold-? WHERE uid=?", (cost_gold, uid))
        _, periods = mission_rows(conn, uid)
        bump_type(conn, uid, periods, "powerups", 1)
        conn.commit()
        after = unit_stats(bdef, level, brow["plus"])
        return jsonify(ok=True, expGained=total, gold=cost_gold, levelUps=ups,
                       before=before, after=after,
                       profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/evolve")
def evolve():
    data = request.get_json(silent=True) or {}
    uid_ = data.get("id")
    d = UNIT_BY_ID.get(uid_)
    ev = (d or {}).get("evo")
    conn = db()
    try:
        uid = uid_of()
        u = ensure_user(conn, uid)
        row = conn.execute("SELECT * FROM owned WHERE uid=? AND unit_id=?", (uid, uid_)).fetchone()
        if not d or not ev or not row:
            return jsonify(ok=False, error="진화할 수 없는 유닛입니다."), 400
        mats = mats_of(conn, uid)
        owned = owned_map(conn, uid)
        for m in ev["mats"]:
            if mats.get(m["id"], 0) < m["n"]:
                return jsonify(ok=False, error="진화 재료가 부족합니다."), 400
        for m in ev.get("units", []):
            if m["id"] not in owned:
                return jsonify(ok=False, error="진화 재료 몬스터가 부족합니다."), 400
        if u["gold"] < ev["gold"]:
            return jsonify(ok=False, error="골드가 부족합니다. (필요 %d)" % ev["gold"]), 400
        before = dict(unit_stats(d, row["level"], row["plus"]))
        before.update({"name": d["name"], "title": d["title"], "rarity": d["rarity"],
                       "art": d["art"], "attr": d["attr"], "role": d["role"]})
        for m in ev["mats"]:
            take_mat(conn, uid, m["id"], m["n"])
        for m in ev.get("units", []):
            conn.execute("DELETE FROM owned WHERE uid=? AND unit_id=?", (uid, m["id"]))
        conn.execute("DELETE FROM owned WHERE uid=? AND unit_id=?", (uid, uid_))
        tgt = ev["to"]
        tdef = UNIT_BY_ID[tgt]
        level = min(row["level"], tdef["levelMax"])
        have = conn.execute("SELECT * FROM owned WHERE uid=? AND unit_id=?", (uid, tgt)).fetchone()
        if have:
            conn.execute("UPDATE owned SET plus=MIN(4, plus+1+?) WHERE uid=? AND unit_id=?",
                         (row["plus"], uid, tgt))
        else:
            conn.execute("INSERT INTO owned(uid, unit_id, level, exp, plus, locked, obtained) "
                         "VALUES(?,?,?,?,?,?,?)",
                         (uid, tgt, level, 0, row["plus"], row["locked"], day_key()))
        conn.execute("UPDATE party SET unit_id=? WHERE uid=? AND unit_id=?", (tgt, uid, uid_))
        conn.execute("UPDATE users SET gold=gold-? WHERE uid=?", (ev["gold"], uid))
        _, periods = mission_rows(conn, uid)
        bump_type(conn, uid, periods, "evolves", 1)
        conn.commit()
        after = dict(unit_stats(tdef, level, row["plus"]))
        after.update({"name": tdef["name"], "title": tdef["title"], "rarity": tdef["rarity"],
                      "art": tdef["art"], "attr": tdef["attr"], "role": tdef["roleKo"],
                      "skill": tdef["skill"], "leader": tdef["leader"]})
        return jsonify(ok=True, before=before, after=after, gold=ev["gold"],
                       profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/gacha")
def gacha():
    data = request.get_json(silent=True) or {}
    count = 10 if int(data.get("count", 1)) >= 10 else 1
    free = bool(data.get("free")) and count == 1
    banner = BANNER_BY_ID.get(data.get("banner") or "standard") or BANNERS[0]
    conn = db()
    try:
        uid = uid_of()
        u = ensure_user(conn, uid)
        if owned_count(conn, uid) >= u["slots"]:
            return jsonify(ok=False, error="몬스터 박스가 가득 찼습니다.", needSlots=True,
                           profile=profile_of(conn, uid)), 400
        cost = 0 if free else (banner["cost10"] if count == 10 else banner["cost"])
        if free and u["free_day"] == day_key():
            return jsonify(ok=False, error="오늘의 무료 소환은 이미 사용했습니다."), 400
        if u["gems"] < cost:
            return jsonify(ok=False, error="마법석이 부족합니다."), 400
        rng = random.SystemRandom()
        results = []
        pulled = []
        g_pool = banner_pool(banner, "SSR") + banner_pool(banner, "SR") + banner_pool(banner, "UR")
        for i in range(count):
            unit = roll_unit(rng, banner)
            if count == 10 and i == 9 and not any(x["rarity"] != "R" for x in pulled) and g_pool:
                unit = rng.choice(g_pool)
            pulled.append(unit)
            res = grant_unit(conn, uid, unit["id"])
            results.append({"id": unit["id"], "isNew": bool(res.get("new")),
                            "plus": res.get("plus") or 0,
                            "refund": res.get("refund"), "overflow": bool(res.get("overflow"))})
        if free:
            conn.execute("UPDATE users SET free_day=? WHERE uid=?", (day_key(), uid))
        conn.execute("UPDATE users SET gems=gems-? WHERE uid=?", (cost, uid))
        _, periods = mission_rows(conn, uid)
        bump_type(conn, uid, periods, "pulls", count)
        conn.commit()
        return jsonify(ok=True, results=results, spent=cost, profile=profile_of(conn, uid))
    finally:
        conn.close()


RARITY_ORDER = ["UR", "SSR", "SR", "R"]


EVO_TARGETS = {ev["to"] for ev in EVOLUTIONS.values()}


def banner_pool(banner, rarity):
    pool = [u for u in UNITS if u["rarity"] == rarity and not u["id"].startswith("littlet_")
            and not u.get("enemy")]
    if banner.get("pool") == "evolved":
        pool = [u for u in pool if u["id"] in EVO_TARGETS]
    return pool


def roll_unit(rng, banner=None):
    b = banner or BANNERS[0]
    rates = b["rates"]
    r = rng.randint(1, 100)
    acc = 0
    want = None
    for rarity in RARITY_ORDER:
        p = rates.get(rarity, 0)
        if not p:
            continue
        acc += p
        if r <= acc:
            want = rarity
            break
    if not want:
        want = [x for x in RARITY_ORDER if rates.get(x)][-1]
    pool = banner_pool(b, want) or [u for u in UNITS if u["rarity"] == want
                                    and not u["id"].startswith("littlet_")
                                    and not u.get("enemy")]
    return rng.choice(pool)


# ---------------------------------------------------------------- 확률 공개
# 소환 로직(roll_unit · BANNERS)에서 그대로 계산해 배너별 등급·캐릭터 제공 확률을 돌려준다.
# 표시값은 소수 둘째 자리 최대잔여법 보정으로 합계가 정확히 100.00%가 된다.
def rate_rows(pairs, banner=None):
    b = banner or BANNERS[0]
    rows = []
    for rarity, gp in pairs:
        pool = banner_pool(b, rarity)
        if not pool:
            continue
        for u in pool:
            rows.append({"id": u["id"], "name": u["name"], "title": u["title"],
                         "attr": u["attr"], "rarity": rarity, "art": u["art"],
                         "exact": gp / len(pool)})
    for r in rows:
        h = r["exact"] * 100.0
        r["_h"] = int(math.floor(h))
        r["_rem"] = h - r["_h"]
    left = 10000 - sum(r["_h"] for r in rows)
    for rtd in sorted(rows, key=lambda r: -r["_rem"])[:max(0, left)]:
        rtd["_h"] += 1
    for r in rows:
        r["pct"] = round(r.pop("_h") / 100.0, 2)
        r.pop("_rem", None)
        r["exact"] = round(r["exact"], 6)
    return rows


def rate_grades(pairs, banner=None):
    b = banner or BANNERS[0]
    out = []
    for rarity, gp in pairs:
        pool = banner_pool(b, rarity)
        out.append({"rarity": rarity, "pct": round(float(gp), 2), "count": len(pool),
                    "perUnitPct": round(gp / len(pool), 2) if pool else 0.0})
    return out


def banner_products(b):
    pairs = [(r, b["rates"][r]) for r in RARITY_ORDER if b["rates"].get(r)]
    rows = rate_rows(pairs, b)
    grades = rate_grades(pairs, b)
    r_pct = b["rates"].get("R", 0)
    g_pool = banner_pool(b, "SSR") + banner_pool(b, "SR") + banner_pool(b, "UR")
    gs = {r: len(banner_pool(b, r)) for r in ("SSR", "SR", "UR")}
    g_pairs = [(r, 100.0 * gs[r] / len(g_pool)) for r in ("UR", "SSR", "SR") if gs.get(r)] if g_pool else []
    g_rows = rate_rows(g_pairs, b)
    g_grades = rate_grades(g_pairs, b)
    trigger = (r_pct / 100.0) ** 9 if r_pct else 0.0
    single_note = ("등급 확률로 등급을 먼저 정한 뒤, 같은 등급 안의 캐릭터에게 균등하게 지급됩니다. "
                   "픽업 확률 보정은 없습니다. 리틀 드래곤과 미등장 등급은 소환 풀에 포함되지 않습니다.")
    ten_note = ("1~9번째 소환은 1회 소환과 동일한 확률로 지급되고, 앞 9회가 모두 R이면 10번째 소환은 "
                "SR 이상에서 균등 지급됩니다.")
    guarantee = None
    if r_pct and g_pool:
        guarantee = {
            "triggerPct": round(trigger * 100.0, 2),
            "triggerExact": round(trigger * 100.0, 4),
            "desc": "앞 9회 소환이 모두 R일 때만 10번째 소환을 SR 이상 %d종에서 균등 추첨 (R 9연속 확률 %.2f%%)"
                    % (len(g_pool), trigger * 100.0),
            "grades": g_grades, "units": g_rows,
        }
    return [
        {"id": "single", "name": "1회 소환", "cost": b["cost"], "draws": 1,
         "grades": grades, "units": rows, "note": single_note, "guarantee": None},
        {"id": "ten", "name": "10회 소환", "cost": b["cost10"], "draws": 10,
         "grades": grades, "units": rows, "note": ten_note, "guarantee": guarantee},
    ]


@app.get("/api/gacha/rates")
def gacha_rates():
    banners = []
    for b in BANNERS:
        banners.append({"id": b["id"], "name": b["name"], "tag": b["tag"], "desc": b["desc"],
                        "pick": b["pick"], "pickSub": b["pickSub"], "art": b["art"],
                        "cost": b["cost"], "cost10": b["cost10"], "rates": b["rates"],
                        "products": banner_products(b)})
    return jsonify(ok=True, updated=day_key(), source="app.py · BANNERS/roll_unit",
                   banners=banners)


@app.post("/api/stamina/refill")
def stamina_refill():
    conn = db()
    try:
        uid = uid_of()
        u = ensure_user(conn, uid)
        st, mx, nxt = tick_stamina(conn, uid)
        if st >= mx:
            return jsonify(ok=False, error="스태미너가 이미 가득 찼습니다."), 400
        if u["gems"] < 1:
            return jsonify(ok=False, error="마법석이 부족합니다."), 400
        conn.execute("UPDATE users SET gems=gems-1, stamina=?, stamina_at=? WHERE uid=?",
                     (mx, now_iso(), uid))
        conn.commit()
        return jsonify(ok=True, gained=mx - st, profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/slots/expand")
def slots_expand():
    conn = db()
    try:
        uid = uid_of()
        u = ensure_user(conn, uid)
        if u["slots"] >= SLOT_MAX:
            return jsonify(ok=False, error="더 이상 확장할 수 없습니다."), 400
        if u["gems"] < 1:
            return jsonify(ok=False, error="마법석이 부족합니다."), 400
        new = min(SLOT_MAX, u["slots"] + SLOT_STEP)
        conn.execute("UPDATE users SET gems=gems-1, slots=? WHERE uid=?", (new, uid))
        conn.commit()
        return jsonify(ok=True, slots=new, added=new - u["slots"],
                       profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/unit/lock")
def unit_lock():
    data = request.get_json(silent=True) or {}
    conn = db()
    try:
        uid = uid_of()
        ensure_user(conn, uid)
        row = conn.execute("SELECT * FROM owned WHERE uid=? AND unit_id=?",
                           (uid, data.get("id"))).fetchone()
        if not row:
            return jsonify(ok=False, error="보유하지 않은 유닛입니다."), 400
        lock = 1 if data.get("locked") else 0
        conn.execute("UPDATE owned SET locked=? WHERE uid=? AND unit_id=?",
                     (lock, uid, data.get("id")))
        conn.commit()
        return jsonify(ok=True, locked=bool(lock), profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/unit/sell")
def unit_sell():
    data = request.get_json(silent=True) or {}
    conn = db()
    try:
        uid = uid_of()
        ensure_user(conn, uid)
        uid_ = data.get("id")
        row = conn.execute("SELECT * FROM owned WHERE uid=? AND unit_id=?", (uid, uid_)).fetchone()
        d = UNIT_BY_ID.get(uid_)
        if not row or not d:
            return jsonify(ok=False, error="보유하지 않은 유닛입니다."), 400
        if row["locked"]:
            return jsonify(ok=False, error="잠긴 유닛은 매각할 수 없습니다."), 400
        if conn.execute("SELECT 1 FROM party WHERE uid=? AND unit_id=?", (uid, uid_)).fetchone():
            return jsonify(ok=False, error="편성 중인 유닛은 매각할 수 없습니다."), 400
        if owned_count(conn, uid) <= 1:
            return jsonify(ok=False, error="마지막 유닛은 매각할 수 없습니다."), 400
        gold = sell_gold(d, row["level"])
        conn.execute("DELETE FROM owned WHERE uid=? AND unit_id=?", (uid, uid_))
        conn.execute("UPDATE users SET gold=gold+? WHERE uid=?", (gold, uid))
        conn.commit()
        return jsonify(ok=True, gold=gold, profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/shop/buy")
def shop_buy():
    data = request.get_json(silent=True) or {}
    item = SHOP_BY_ID.get(data.get("item"))
    if not item:
        return jsonify(ok=False, error="알 수 없는 상품입니다."), 400
    attr = data.get("attr")
    if item.get("attr") and attr not in ATTRS:
        return jsonify(ok=False, error="속성을 선택하세요."), 400
    conn = db()
    try:
        uid = uid_of()
        u = ensure_user(conn, uid)
        price = item["price"]
        need_gems = price.get("gems", 0)
        need_gold = price.get("gold", 0)
        if u["gems"] < need_gems:
            return jsonify(ok=False, error="마법석이 부족합니다."), 400
        if u["gold"] < need_gold:
            return jsonify(ok=False, error="골드가 부족합니다."), 400
        granted = {}
        if item["id"] == "stamina":
            st, mx, _ = tick_stamina(conn, uid)
            if st >= mx:
                return jsonify(ok=False, error="스태미너가 이미 가득 찼습니다."), 400
            conn.execute("UPDATE users SET stamina=?, stamina_at=? WHERE uid=?", (mx, now_iso(), uid))
            granted = {"stamina": mx - st}
        elif item["id"] == "slots":
            if u["slots"] >= SLOT_MAX:
                return jsonify(ok=False, error="더 이상 확장할 수 없습니다."), 400
            new = min(SLOT_MAX, u["slots"] + SLOT_STEP)
            conn.execute("UPDATE users SET slots=? WHERE uid=?", (new, uid))
            granted = {"slots": new - u["slots"]}
        elif item["id"] == "rune":
            add_mat(conn, uid, "rune_%s" % attr, 2, commit=False)
            granted = {"rune_%s" % attr: 2}
        elif item["id"] == "spirit":
            add_mat(conn, uid, "spirit_%s" % attr, 1, commit=False)
            granted = {"spirit_%s" % attr: 1}
        elif item["id"] == "evostarter":
            add_mat(conn, uid, "rune_%s" % attr, 3, commit=False)
            add_mat(conn, uid, "spirit_%s" % attr, 2, commit=False)
            add_mat(conn, uid, "seed_%s" % attr, 1, commit=False)
            granted = {"rune_%s" % attr: 3, "spirit_%s" % attr: 2, "seed_%s" % attr: 1}
        elif item["id"] == "enhpack":
            add_mat(conn, uid, "king_%s" % attr, 2, commit=False)
            granted = {"king_%s" % attr: 2}
        elif item["id"] == "goldx":
            conn.execute("UPDATE users SET gold=gold+5000 WHERE uid=?", (uid,))
            granted = {"gold": 5000}
        conn.execute("UPDATE users SET gems=gems-?, gold=gold-? WHERE uid=?",
                     (need_gems, need_gold, uid))
        conn.commit()
        return jsonify(ok=True, item=item["id"], granted=granted,
                       profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/shop/buy_gems")
def shop_buy_gems():
    """프로토타입 결제.  실서비스에서는 receipt_token을 Google Play 영수증으로 검증한다."""
    data = request.get_json(silent=True) or {}
    pack = GEM_PACK_BY_ID.get(data.get("pack"))
    if not pack:
        return jsonify(ok=False, error="알 수 없는 상품입니다."), 400
    receipt = (data.get("receipt_token") or "")[:400]
    conn = db()
    try:
        uid = uid_of()
        ensure_user(conn, uid)
        first = conn.execute("SELECT 1 FROM firstbuy WHERE uid=? AND pack=?",
                             (uid, pack["id"])).fetchone() is None
        bonus = FIRST_BONUS[pack["id"]] if first else 0
        total = pack["gems"] + bonus
        conn.execute("UPDATE users SET gems=gems+? WHERE uid=?", (total, uid))
        if first:
            conn.execute("INSERT OR IGNORE INTO firstbuy(uid, pack) VALUES(?,?)", (uid, pack["id"]))
        conn.execute("INSERT INTO purchases(uid, pack, gems, price, bonus, first, receipt, ts) "
                     "VALUES(?,?,?,?,?,?,?,?)",
                     (uid, pack["id"], total, pack["price"], bonus, 1 if first else 0,
                      receipt, now_iso()))
        conn.commit()
        return jsonify(ok=True, pack=pack["id"], granted=pack["gems"], bonus=bonus,
                       total=total, first=first, price=pack["price"],
                       mode="receipt" if receipt else "prototype",
                       profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/mission/claim")
def mission_claim():
    data = request.get_json(silent=True) or {}
    mid = data.get("id")
    m = MISSION_BY_ID.get(mid)
    if not m:
        return jsonify(ok=False, error="알 수 없는 미션입니다."), 400
    conn = db()
    try:
        uid = uid_of()
        ensure_user(conn, uid)
        miss, periods = mission_rows(conn, uid)
        state = miss.get(mid, {})
        if state.get("claimed"):
            return jsonify(ok=False, error="이미 수령했습니다."), 400
        if state.get("progress", 0) < m["goal"]:
            return jsonify(ok=False, error="아직 완료되지 않았습니다."), 400
        period = periods[state["group"]]
        conn.execute("INSERT OR REPLACE INTO missions(uid, mid, period, progress, claimed) "
                     "VALUES(?,?,?,?,1)", (uid, mid, period, state["progress"]))
        rw = m["reward"]
        conn.execute("UPDATE users SET gold=gold+?, gems=gems+? WHERE uid=?",
                     (rw.get("gold", 0), rw.get("gems", 0), uid))
        conn.commit()
        return jsonify(ok=True, reward=rw, profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.post("/api/checkin")
def checkin():
    conn = db()
    try:
        uid = uid_of()
        u = ensure_user(conn, uid)
        if u["checkin_last"] == day_key():
            return jsonify(ok=False, error="오늘은 이미 출석했습니다."), 400
        day = (u["checkin_day"] % 7) + 1
        reward = CHECKIN[day - 1]
        conn.execute("UPDATE users SET checkin_day=?, checkin_last=?, gold=gold+?, gems=gems+? "
                     "WHERE uid=?",
                     (day, day_key(), reward.get("gold", 0), reward.get("gems", 0), uid))
        conn.commit()
        return jsonify(ok=True, day=day, reward=reward, profile=profile_of(conn, uid))
    finally:
        conn.close()


@app.get("/api/ranking")
def ranking():
    dungeon = DUNGEON_BY_ID.get(request.args.get("dungeon", "fire"))
    if not dungeon:
        return jsonify(ok=False, error="알 수 없는 던전입니다."), 400
    stage_ids = [s["id"] for s in STAGE_BY_DUNGEON[dungeon["id"]]]
    conn = db()
    try:
        uid = uid_of()
        marks = ",".join("?" * len(stage_ids))
        rows = []
        best = None
        for r in conn.execute("SELECT * FROM clears WHERE dungeon_id IN (%s)" % marks, stage_ids):
            if r["uid"] == uid and (best is None or r["best_score"] > best):
                best = r["best_score"]
        if best is not None:
            rows.append({"name": "나", "guild": "나의 기록", "score": best,
                         "combo": 0, "turns": 0, "me": True})
        rows += rival_scores(dungeon)
        rows.sort(key=lambda x: x["score"], reverse=True)
        mine = None
        for i, r in enumerate(rows):
            r["rank"] = i + 1
            if r.get("me"):
                mine = i + 1
        return jsonify(ok=True, dungeon=dungeon["id"], rows=rows[:15], myRank=mine)
    finally:
        conn.close()


@app.after_request
def allow_cors(resp):
    """독립 서버 / Capacitor 앱(다른 오리진의 웹뷰)에서도 API를 쓸 수 있게 한다."""
    if request.path.startswith("/api/"):
        resp.headers["Access-Control-Allow-Origin"] = "*"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, X-User, X-Token"
        resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        resp.headers["Access-Control-Max-Age"] = "600"
    return resp


@app.get("/api/health")
def health():
    return jsonify(ok=True, version=5, units=len(UNITS), dungeons=len(DUNGEONS),
                   stages=len(STAGES))


@app.get("/")
def index():
    return send_from_directory(app.root_path, "index.html")


@app.get("/<path:p>")
def static_file(p):
    """로컬 미리보기용 정적 파일.  (미니앱에서는 앱이 페이지를 직접 띄운다)"""
    if p.startswith("api/"):
        abort(404)
    return send_from_directory(app.root_path, p)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "8777")), debug=False)
