// Đo kích thước payload broadcast của một ván dài.
// Chạy: node frontend/scripts/measure-payload.mjs
import board from '../src/data/board.json' with { type: 'json' };

const LOG = 'Người chơi ABC đã tung được 3 và 4, tổng 7. Đi vào ô [Vịnh Hạ Long]. Trả tiền thuê $250.';

function makeState(logCount) {
  return {
    roomCode: 'ABCD',
    players: Array.from({ length: 4 }, (_, i) => ({
      id: 'socket' + i, name: 'P' + i, money: 1500, position: 0,
      isBankrupt: false, inJail: false, jailTurns: 0,
      color: '#fff', getOutOfJailCards: 0, tokenSkin: 'default',
    })),
    tiles: board.map((t) => ({
      id: t.id, ownerId: null, houses: 0, hotel: false, mortgaged: false, ownerVisits: 0,
    })),
    logs: Array.from({ length: logCount }, () => LOG),
  };
}

const kb = (o) => (Buffer.byteLength(JSON.stringify(o)) / 1024).toFixed(1);

console.log('--- Payload broadcast ---');
console.log('Toàn bộ 600 log      :', kb(makeState(600)), 'KB');
console.log('Chỉ 1 log mới        :', kb(makeState(1)), 'KB');
console.log('Chỉ 5 log mới        :', kb(makeState(5)), 'KB');
