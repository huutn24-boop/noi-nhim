(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NoiThuAnimals = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PALETTE = [
    { bg: '#FFF4E6', accent: '#EA580C' },
    { bg: '#FFEBF2', accent: '#E11D48' },
    { bg: '#ECFDF5', accent: '#059669' },
    { bg: '#EFF6FF', accent: '#2563EB' },
    { bg: '#F3EEFF', accent: '#7C3AED' },
    { bg: '#FEF9C3', accent: '#CA8A04' },
    { bg: '#E6FAFE', accent: '#0891B2' },
    { bg: '#FFF0E0', accent: '#D97706' }
  ];

  var NAMES = [
    'Chào buổi sáng', 'Chống cằm tim', 'Bắn tim tay', 'Nháy mắt giơ V', 'Ngạc nhiên che miệng', 'Làm tim hai tay',
    'Suy nghĩ dấu hỏi', 'Phồng má dỗi', 'Cười tít mắt', 'Ngủ gật Zzz', 'Khóc nhè', 'Tuyệt vời sao vàng',
    'Cố lên nào', 'Ôm thỏ hồng', 'Gõ MacBook', 'Chăm đọc sách', 'Bắn pháo giấy', 'Tốt nghiệp vui',
    'Vẫy tay thân thiện', 'Trái tim ngập tràn', 'Nâng cằm rạng rỡ', 'Thắc mắc nhẹ', 'Thả like tia nắng', 'Nháy mắt xinh',
    'Bất ngờ quá', 'Khóc tuôn trào', 'Gối tay ngủ ngoan', 'Hờn dỗi lắm nha', 'Thổi nụ hôn', 'Bắn tim đáng yêu',
    'Quyết tâm cao', 'Ôm gối tim hồng', 'Giơ tay OK', 'Reo vui hớn hở', 'Ăn mừng tung hoa', 'Tốt nghiệp lấp lánh',
    'Chào Hi!', 'Thả tim hai tay', 'Ôm má mơ màng', 'Hỏi chấm nhẹ', 'Chạm cằm suy tư', 'Giơ tay OK!',
    'Ngạc nhiên Ồ!', 'Cau mày giận dỗi', 'Rối não phồng má', 'Nháy mắt tim hồng', 'Ăn snack giòn rụm', 'Uống trà sữa',
    'Ngủ ngoan ZzZ', 'Khóc nhè nức nở', 'Đeo kính ngầu', 'Ghi chép chăm chỉ', 'Làm việc laptop', 'Đọc sách tím',
    'Ôm bó hoa hồng', 'Ôm gấu thỏ kem', 'Chụp ảnh kỷ niệm', 'Đội nón cói nắng vàng', 'Cố lên nha!', 'Bắn tim dịu dàng',
    'Dễ thương quá'
  ];

  var ANIMALS = NAMES.map(function (name, index) {
    var num = String(index + 1).padStart(2, '0');
    var tone = PALETTE[index % PALETTE.length];
    return {
      id: 'sticker_' + num,
      name: name,
      kind: 'sticker',
      bg: tone.bg,
      accent: tone.accent,
      image: 'assets/tiles/tile_' + num + '.png'
    };
  });

  var ANIMAL_MAP = Object.create(null);
  for (var i = 0; i < ANIMALS.length; i++) {
    ANIMAL_MAP[ANIMALS[i].id] = ANIMALS[i];
  }

  function getAnimal(id) {
    return ANIMAL_MAP[id] || null;
  }

  function getAnimalIds(limit) {
    var count = typeof limit === 'number' ? Math.min(limit, ANIMALS.length) : ANIMALS.length;
    var ids = [];
    for (var i = 0; i < count; i++) {
      ids.push(ANIMALS[i].id);
    }
    return ids;
  }

  return {
    ANIMALS: ANIMALS,
    getAnimal: getAnimal,
    getAnimalIds: getAnimalIds
  };
});
