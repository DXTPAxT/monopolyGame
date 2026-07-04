// Cosmetic skins (chọn ở lobby). Token = quân cờ, board/dice theme.
export interface TokenSkin { id: string; emoji: string; name: string; }

export const TOKEN_SKINS: TokenSkin[] = [
  { id: 'motorbike', emoji: '🛵', name: 'Xe máy' },
  { id: 'car', emoji: '🚗', name: 'Ô tô' },
  { id: 'dragon', emoji: '🐉', name: 'Rồng' },
  { id: 'pho', emoji: '🍜', name: 'Tô phở' },
  { id: 'coconut', emoji: '🥥', name: 'Dừa' },
  { id: 'tiger', emoji: '🐯', name: 'Hổ' },
  { id: 'hat', emoji: '👒', name: 'Nón' },
  { id: 'rocket', emoji: '🚀', name: 'Phi thuyền' },
  { id: 'ufo', emoji: '🛸', name: 'Đĩa bay' },
  { id: 'phoenix', emoji: '🦅', name: 'Phượng hoàng' },
  { id: 'ninja', emoji: '🥷', name: 'Ninja' },
  { id: 'mermaid', emoji: '🧜‍♀️', name: 'Nàng tiên cá' },
  { id: 'robot', emoji: '🤖', name: 'Robot' },
  { id: 'unicorn', emoji: '🦄', name: 'Kỳ lân' },
  { id: 'octopus', emoji: '🐙', name: 'Bạch tuộc' },
  { id: 'ghost', emoji: '👻', name: 'Ma quỷ' },
  { id: 'crown', emoji: '👑', name: 'Vương miện' },
  { id: 'diamond', emoji: '💎', name: 'Kim cương' },
  { id: 'astronaut', emoji: '🧑‍🚀', name: 'Phi hành gia' },
  { id: 'cat', emoji: '🐱', name: 'Mèo thần tài' },
];

export const DEFAULT_TOKEN_SKIN = 'motorbike';

export function tokenEmoji(skinId: string): string {
  return TOKEN_SKINS.find((s) => s.id === skinId)?.emoji ?? '🎲';
}

export const BOARD_SKINS = [
  { id: 'neon', name: 'Neon Casino' },
  { id: 'classic', name: 'Cổ điển' },
  { id: 'tet', name: 'Tết Việt Nam' },
  { id: 'cyberpunk', name: 'Cyberpunk' },
  { id: 'ocean', name: 'Đại Dương' },
  { id: 'wukong', name: 'Tây Du Ký' },
  { id: 'galaxy', name: 'Galaxy' },
  { id: 'sakura', name: 'Sakura' },
];

export const DICE_SKINS = [
  { id: 'neon', name: 'Neon' },
  { id: 'jade', name: 'Ngọc' },
  { id: 'wood', name: 'Gỗ' },
  { id: 'lava', name: 'Dung nham' },
  { id: 'ice', name: 'Băng giá' },
  { id: 'galaxy', name: 'Galaxy' },
  { id: 'sakura', name: 'Sakura' },
  { id: 'gold', name: 'Vàng ròng' },
];
