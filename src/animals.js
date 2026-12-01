(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NoiThuAnimals = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ANIMALS = [
    {
      id: 'sticker_cry',
      name: 'Mếu máo 1',
      kind: 'sticker',
      bg: '#E8F4FF',
      accent: '#3B82F6',
      image: 'assets/tiles/tile_01.png'
    },
    {
      id: 'sticker_hmph',
      name: 'Giận dỗi',
      kind: 'sticker',
      bg: '#FFF1E6',
      accent: '#EA580C',
      image: 'assets/tiles/tile_02.png'
    },
    {
      id: 'sticker_icecream',
      name: 'Kem dâu',
      kind: 'sticker',
      bg: '#FFEFF5',
      accent: '#EC4899',
      image: 'assets/tiles/tile_03.png'
    },
    {
      id: 'sticker_sob',
      name: 'Khóc nhè',
      kind: 'sticker',
      bg: '#F3EEFF',
      accent: '#7C3AED',
      image: 'assets/tiles/tile_04.png'
    },
    {
      id: 'sticker_wink',
      name: 'Nháy mắt',
      kind: 'sticker',
      bg: '#FEF9C3',
      accent: '#CA8A04',
      image: 'assets/tiles/tile_05.png'
    },
    {
      id: 'sticker_kiss',
      name: 'Thả tim',
      kind: 'sticker',
      bg: '#FFE8F0',
      accent: '#E11D48',
      image: 'assets/tiles/tile_06.png'
    },
    {
      id: 'photo_aodai_front',
      name: 'Áo dài xanh',
      kind: 'photo',
      bg: '#E8F2FF',
      accent: '#2563EB',
      image: 'assets/tiles/tile_07.png'
    },
    {
      id: 'photo_aodai_side',
      name: 'Dáng áo dài',
      kind: 'photo',
      bg: '#E6FAFE',
      accent: '#0891B2',
      image: 'assets/tiles/tile_08.png'
    },
    {
      id: 'photo_lake',
      name: 'Du thuyền hồ',
      kind: 'photo',
      bg: '#ECFDF5',
      accent: '#059669',
      image: 'assets/tiles/tile_09.png'
    },
    {
      id: 'photo_cafe',
      name: 'Góc cà phê',
      kind: 'photo',
      bg: '#FEF3C7',
      accent: '#D97706',
      image: 'assets/tiles/tile_10.png'
    },
    {
      id: 'photo_wall',
      name: 'Chống cằm',
      kind: 'photo',
      bg: '#FFF7ED',
      accent: '#EA580C',
      image: 'assets/tiles/tile_11.png'
    },
    {
      id: 'photo_mountain',
      name: 'Đỉnh núi xanh',
      kind: 'photo',
      bg: '#ECFCCB',
      accent: '#65A30D',
      image: 'assets/tiles/tile_12.png'
    },
    {
      id: 'photo_hall',
      name: 'Hội trường',
      kind: 'photo',
      bg: '#EFF6FF',
      accent: '#0284C7',
      image: 'assets/tiles/tile_13.png'
    },
    {
      id: 'photo_selfie',
      name: 'Tạo dáng xinh',
      kind: 'photo',
      bg: '#FDF2F8',
      accent: '#DB2777',
      image: 'assets/tiles/tile_14.png'
    }
  ];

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
