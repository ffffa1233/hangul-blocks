// Room logic for online Sudoku duel. Pure state machine, no I/O — unit-testable.
// Status flow: lobby -> playing -> finished -> (rematch) -> lobby
'use strict';
const crypto = require('crypto');

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no I/L/O/0/1 confusion
const DIFFICULTIES = ['easy', 'medium', 'hard', 'master'];
const HELP_MODES = ['nohint', 'hint'];
const MAX_PLAYERS = 2;

function randCode(len) {
  let s = '';
  const bytes = crypto.randomBytes(len);
  for (let i = 0; i < len; i++) s += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  return s;
}
function randToken() { return crypto.randomBytes(16).toString('hex'); }
function cleanName(name, fallback) {
  const n = String(name == null ? '' : name).trim().slice(0, 16);
  return n || fallback;
}
function err(message, status) { return { ok: false, error: message, status: status || 400 }; }

class RoomStore {
  constructor(opts) {
    opts = opts || {};
    this.rooms = new Map();
    this.now = opts.now || (() => Date.now());
    this.ttlMs = opts.ttlMs || 2 * 60 * 60 * 1000; // idle rooms expire after 2h
    this.maxRooms = opts.maxRooms || 200;
    this.countdownMs = opts.countdownMs == null ? 3500 : opts.countdownMs;
  }

  createRoom(difficulty, name, helpMode) {
    this.sweep();
    if (this.rooms.size >= this.maxRooms) return err('서버 방이 가득 찼어요', 503);
    let code;
    do { code = randCode(6); } while (this.rooms.has(code));
    const room = {
      code,
      difficulty: DIFFICULTIES.includes(difficulty) ? difficulty : 'medium',
      helpMode: HELP_MODES.includes(helpMode) ? helpMode : 'nohint', // host-chosen, shown to guest
      status: 'lobby', // lobby | playing | finished
      seed: null,
      startAt: null,
      winnerId: null,
      endReason: null, // 'finish' | 'leave' once finished
      round: 0,
      players: [], // {id, token, name, ready, connected, filled, mistakes, finished, finishSeconds}
      createdAt: this.now(),
      touchedAt: this.now()
    };
    this.rooms.set(code, room);
    const joined = this._addPlayer(room, name, '방장');
    return { ok: true, room: this.snapshot(room), playerId: joined.id, token: joined.token };
  }

  joinRoom(code, name) {
    const room = this.rooms.get(String(code || '').toUpperCase());
    if (!room) return err('방을 찾을 수 없어요. 코드를 확인해 주세요', 404);
    if (room.players.length >= MAX_PLAYERS) return err('방이 가득 찼어요 (2명)', 409);
    // Only lobby rooms accept new players. Joining a finished room (possible
    // after one player left) would strand the joiner with no lobby/game UI.
    if (room.status !== 'lobby') return err('이미 대결이 시작된 방이에요', 409);
    const joined = this._addPlayer(room, name, '상대');
    this._touch(room);
    return { ok: true, room: this.snapshot(room), playerId: joined.id, token: joined.token };
  }

  _addPlayer(room, name, fallback) {
    const player = {
      id: randCode(8), token: randToken(),
      name: cleanName(name, fallback),
      ready: false, connected: false,
      filled: 0, mistakes: 0, finished: false, finishSeconds: null
    };
    room.players.push(player);
    return player;
  }

  // Authenticate a player action. Returns {room, player} or error object.
  auth(code, playerId, token) {
    const room = this.rooms.get(String(code || '').toUpperCase());
    if (!room) return err('방을 찾을 수 없어요', 404);
    const player = room.players.find(p => p.id === playerId && p.token === token);
    if (!player) return err('플레이어 인증에 실패했어요', 403);
    return { ok: true, room, player };
  }

  setReady(code, playerId, token, ready) {
    const a = this.auth(code, playerId, token);
    if (!a.ok) return a;
    if (a.room.status !== 'lobby') return err('대기 중에만 준비를 바꿀 수 있어요', 409);
    a.player.ready = !!ready;
    this._touch(a.room);
    return { ok: true, room: this.snapshot(a.room) };
  }

  start(code, playerId, token) {
    const a = this.auth(code, playerId, token);
    if (!a.ok) return a;
    const room = a.room;
    if (room.players[0].id !== playerId) return err('방장만 시작할 수 있어요', 403);
    if (room.status !== 'lobby') return err('이미 시작됐어요', 409);
    if (room.players.length < 2) return err('상대가 아직 입장하지 않았어요', 409);
    if (!room.players.every(p => p.ready)) return err('두 명 모두 준비해야 시작할 수 있어요', 409);
    room.status = 'playing';
    room.seed = randCode(6);
    room.startAt = this.now() + this.countdownMs; // synchronized start moment
    room.winnerId = null;
    room.endReason = null;
    room.round++;
    room.players.forEach(p => { p.filled = 0; p.mistakes = 0; p.finished = false; p.finishSeconds = null; });
    this._touch(room);
    return { ok: true, room: this.snapshot(room) };
  }

  progress(code, playerId, token, filled, mistakes) {
    const a = this.auth(code, playerId, token);
    if (!a.ok) return a;
    if (a.room.status !== 'playing') return err('대결 중이 아니에요', 409);
    if (this.now() < a.room.startAt) return err('아직 시작 전이에요', 409);
    a.player.filled = Math.max(0, Math.min(81, Math.floor(Number(filled) || 0)));
    // No-hint rooms never store mistakes, so correctness cannot leak via the
    // opponent bar even from a modified client.
    a.player.mistakes = a.room.helpMode === 'hint'
      ? Math.max(0, Math.floor(Number(mistakes) || 0)) : 0;
    this._touch(a.room);
    return { ok: true, room: this.snapshot(a.room) };
  }

  finish(code, playerId, token, seconds, mistakes) {
    const a = this.auth(code, playerId, token);
    if (!a.ok) return a;
    const room = a.room;
    if (room.status === 'finished') {
      // Late finish from the loser: record it, winner stays.
      if (!a.player.finished) {
        a.player.finished = true;
        a.player.finishSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
        a.player.mistakes = room.helpMode === 'hint'
          ? Math.max(0, Math.floor(Number(mistakes) || 0)) : 0;
        a.player.filled = 81;
        this._touch(room);
      }
      return { ok: true, room: this.snapshot(room), winner: room.winnerId === playerId };
    }
    if (room.status !== 'playing') return err('대결 중이 아니에요', 409);
    // A finish during the synchronized countdown (before the board opens)
    // must not declare a winner.
    if (this.now() < room.startAt) return err('아직 시작 전이에요', 409);
    a.player.finished = true;
    a.player.filled = 81;
    a.player.finishSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
    a.player.mistakes = room.helpMode === 'hint'
      ? Math.max(0, Math.floor(Number(mistakes) || 0)) : 0;
    room.status = 'finished';
    room.winnerId = playerId; // first finisher wins
    room.endReason = 'finish';
    this._touch(room);
    return { ok: true, room: this.snapshot(room), winner: true };
  }

  rematch(code, playerId, token) {
    const a = this.auth(code, playerId, token);
    if (!a.ok) return a;
    const room = a.room;
    if (room.status !== 'finished') return err('대결이 끝난 뒤에 재대결할 수 있어요', 409);
    room.status = 'lobby';
    room.seed = null;
    room.startAt = null;
    room.winnerId = null;
    room.endReason = null;
    room.players.forEach(p => {
      p.ready = false; p.filled = 0; p.mistakes = 0;
      p.finished = false; p.finishSeconds = null;
    });
    this._touch(room);
    return { ok: true, room: this.snapshot(room) };
  }

  leave(code, playerId, token) {
    const a = this.auth(code, playerId, token);
    if (!a.ok) return a;
    const room = a.room;
    room.players = room.players.filter(p => p.id !== playerId);
    if (room.players.length === 0) this.rooms.delete(room.code);
    else {
      if (room.status === 'playing') {
        room.status = 'finished';
        room.winnerId = room.players[0].id;
        room.endReason = 'leave'; // winner did not finish the board
      }
      this._touch(room);
    }
    return { ok: true, room: room.players.length ? this.snapshot(room) : null };
  }

  setConnected(code, playerId, connected) {
    const room = this.rooms.get(String(code || '').toUpperCase());
    if (!room) return null;
    const player = room.players.find(p => p.id === playerId);
    if (!player) return null;
    player.connected = !!connected;
    this._touch(room);
    return this.snapshot(room);
  }

  getRoom(code) {
    const room = this.rooms.get(String(code || '').toUpperCase());
    return room ? this.snapshot(room) : null;
  }

  // Public view: never leak tokens. Seed revealed only once playing/finished.
  snapshot(room) {
    return {
      code: room.code,
      difficulty: room.difficulty,
      helpMode: room.helpMode,
      status: room.status,
      seed: room.status === 'lobby' ? null : room.seed,
      startAt: room.startAt,
      serverNow: this.now(),
      winnerId: room.winnerId,
      endReason: room.endReason,
      round: room.round,
      players: room.players.map((p, i) => ({
        id: p.id, name: p.name, isHost: i === 0,
        ready: p.ready, connected: p.connected,
        filled: p.filled, mistakes: p.mistakes,
        finished: p.finished, finishSeconds: p.finishSeconds
      }))
    };
  }

  _touch(room) { room.touchedAt = this.now(); }

  sweep() {
    const cutoff = this.now() - this.ttlMs;
    for (const [code, room] of this.rooms) {
      // Never expire a room someone is still connected to (e.g. a long
      // lobby wait); SSE heartbeats do not count as activity.
      if (room.touchedAt < cutoff && !room.players.some(p => p.connected)) {
        this.rooms.delete(code);
      }
    }
  }
}

module.exports = { RoomStore, DIFFICULTIES, HELP_MODES };
