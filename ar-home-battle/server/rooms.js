// 홈배틀 AR 온라인 방 로직 (순수, 테스트 가능). HP는 서버가 정한다.
'use strict';
const crypto = require('crypto');

const MAX_HP = 500;
const WINS_NEEDED = 2;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function makeCode(rand) {
  let s = '';
  for (let i = 0; i < 6; i++) s += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length)];
  return s;
}
function makeToken() { return crypto.randomBytes(16).toString('hex'); }
function cleanName(name, fallback) {
  const n = String(name == null ? '' : name).trim().slice(0, 12);
  return n || fallback;
}

class RoomStore {
  constructor(opts) {
    opts = opts || {};
    this.rooms = new Map();
    this.now = opts.now || (() => Date.now());
    this.rand = opts.rand || Math.random;
    this.countdownMs = opts.countdownMs == null ? 3000 : opts.countdownMs;
    this.idleMs = opts.idleMs == null ? 2 * 60 * 60 * 1000 : opts.idleMs;
  }

  cleanup() {
    const t = this.now();
    for (const [code, room] of this.rooms) {
      if (t - room.updatedAt > this.idleMs) this.rooms.delete(code);
    }
  }

  snapshot(room) {
    return {
      code: room.code,
      phase: room.phase, // lobby | countdown | playing | roundEnd | matchEnd
      startAt: room.startAt,
      round: room.round,
      winsNeeded: WINS_NEEDED,
      players: room.players.map(p => ({
        id: p.id, name: p.name, host: p.host, ready: p.ready,
        hp: p.hp, wins: p.wins, connected: p.connected
      })),
      lastHit: room.lastHit,
      roundWinnerId: room.roundWinnerId,
      matchWinnerId: room.matchWinnerId,
      serverNow: this.now()
    };
  }

  create(name) {
    this.cleanup();
    let code = makeCode(this.rand);
    while (this.rooms.has(code)) code = makeCode(this.rand);
    const player = {
      id: 'p1', token: makeToken(), name: cleanName(name, '플레이어 1'),
      host: true, ready: false, hp: MAX_HP, wins: 0, connected: true
    };
    const room = {
      code, phase: 'lobby', players: [player], round: 0,
      startAt: 0, lastHit: null, roundWinnerId: null, matchWinnerId: null,
      updatedAt: this.now()
    };
    this.rooms.set(code, room);
    return { ok: true, code, token: player.token, playerId: player.id, room: this.snapshot(room) };
  }

  _room(code) { return this.rooms.get(String(code || '').toUpperCase()) || null; }
  _player(room, token) { return room.players.find(p => p.token === token) || null; }
  _touch(room) { room.updatedAt = this.now(); }
  _err(status, error) { return { ok: false, status, error }; }

  join(code, name) {
    this.cleanup();
    const room = this._room(code);
    if (!room) return this._err(404, '방을 찾을 수 없어요. 코드를 확인해 주세요.');
    if (room.players.length >= 2) return this._err(409, '이미 두 명이 들어간 방이에요.');
    if (room.phase !== 'lobby') return this._err(409, '이미 시작된 방이에요.');
    const player = {
      id: 'p2', token: makeToken(), name: cleanName(name, '플레이어 2'),
      host: false, ready: false, hp: MAX_HP, wins: 0, connected: true
    };
    room.players.push(player);
    this._touch(room);
    return { ok: true, code: room.code, token: player.token, playerId: player.id, room: this.snapshot(room) };
  }

  ready(code, token, ready) {
    const room = this._room(code);
    if (!room) return this._err(404, '방을 찾을 수 없어요.');
    const p = this._player(room, token);
    if (!p) return this._err(403, '이 방의 플레이어가 아니에요.');
    if (room.phase !== 'lobby') return this._err(409, '지금은 준비 상태를 바꿀 수 없어요.');
    p.ready = !!ready;
    this._touch(room);
    return { ok: true, room: this.snapshot(room) };
  }

  start(code, token) {
    const room = this._room(code);
    if (!room) return this._err(404, '방을 찾을 수 없어요.');
    const p = this._player(room, token);
    if (!p) return this._err(403, '이 방의 플레이어가 아니에요.');
    if (!p.host) return this._err(403, '방장만 시작할 수 있어요.');
    if (room.players.length < 2) return this._err(409, '상대가 아직 들어오지 않았어요.');
    if (!room.players.every(x => x.ready)) return this._err(409, '두 명 모두 준비를 눌러야 해요.');
    if (room.phase !== 'lobby' && room.phase !== 'roundEnd') {
      return this._err(409, '지금은 시작할 수 없어요.');
    }
    room.round++;
    room.phase = 'countdown';
    room.startAt = this.now() + this.countdownMs;
    room.roundWinnerId = null;
    room.lastHit = null;
    for (const x of room.players) x.hp = MAX_HP;
    this._touch(room);
    return { ok: true, room: this.snapshot(room) };
  }

  // 카운트다운이 지났으면 playing으로 넘긴다. hit/조회 때 호출.
  _advance(room) {
    if (room.phase === 'countdown' && this.now() >= room.startAt) room.phase = 'playing';
  }

  hit(code, token, damage) {
    const room = this._room(code);
    if (!room) return this._err(404, '방을 찾을 수 없어요.');
    const p = this._player(room, token);
    if (!p) return this._err(403, '이 방의 플레이어가 아니에요.');
    this._advance(room);
    if (room.phase !== 'playing') return this._err(409, '아직 대결 중이 아니에요.');
    const dmg = Math.max(1, Math.min(120, Math.round(Number(damage) || 0)));
    if (!dmg) return this._err(400, '데미지 값이 잘못됐어요.');
    const target = room.players.find(x => x.id !== p.id);
    target.hp = Math.max(0, target.hp - dmg);
    room.lastHit = { byId: p.id, targetId: target.id, damage: dmg, targetHp: target.hp, at: this.now() };
    if (target.hp <= 0) {
      p.wins++;
      room.roundWinnerId = p.id;
      room.phase = p.wins >= WINS_NEEDED ? 'matchEnd' : 'roundEnd';
      if (room.phase === 'matchEnd') room.matchWinnerId = p.id;
      for (const x of room.players) x.ready = false;
    }
    this._touch(room);
    return { ok: true, room: this.snapshot(room) };
  }

  rematch(code, token) {
    const room = this._room(code);
    if (!room) return this._err(404, '방을 찾을 수 없어요.');
    const p = this._player(room, token);
    if (!p) return this._err(403, '이 방의 플레이어가 아니에요.');
    if (room.phase !== 'roundEnd' && room.phase !== 'matchEnd') {
      return this._err(409, '라운드가 끝난 뒤에 다시 할 수 있어요.');
    }
    if (room.phase === 'matchEnd') {
      room.round = 0;
      for (const x of room.players) x.wins = 0;
      room.matchWinnerId = null;
    }
    room.phase = 'lobby';
    room.roundWinnerId = null;
    room.lastHit = null;
    for (const x of room.players) { x.ready = false; x.hp = MAX_HP; }
    this._touch(room);
    return { ok: true, room: this.snapshot(room) };
  }

  leave(code, token) {
    const room = this._room(code);
    if (!room) return { ok: true, room: null };
    const p = this._player(room, token);
    if (!p) return this._err(403, '이 방의 플레이어가 아니에요.');
    p.connected = false;
    const other = room.players.find(x => x.id !== p.id);
    if (other && (room.phase === 'playing' || room.phase === 'countdown')) {
      // 상대가 나가면 남은 사람이 라운드 승리
      other.wins++;
      room.roundWinnerId = other.id;
      room.phase = other.wins >= WINS_NEEDED ? 'matchEnd' : 'roundEnd';
      if (room.phase === 'matchEnd') room.matchWinnerId = other.id;
      room.lastHit = { byId: other.id, targetId: p.id, damage: 0, targetHp: p.hp, at: this.now(), forfeit: true };
    }
    this._touch(room);
    return { ok: true, room: this.snapshot(room) };
  }

  get(code, token) {
    const room = this._room(code);
    if (!room) return this._err(404, '방을 찾을 수 없어요.');
    if (token && !this._player(room, token)) return this._err(403, '이 방의 플레이어가 아니에요.');
    this._advance(room);
    return { ok: true, room: this.snapshot(room) };
  }
}

module.exports = { RoomStore, MAX_HP, WINS_NEEDED };
