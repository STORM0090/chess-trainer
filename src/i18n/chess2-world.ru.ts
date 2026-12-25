// The texts of the 3D showcase of Chess 2, loaded together with it.

export const world = {
  title: 'Витрина 3D',
  loading: 'Расставляем фигуры…',
  canvas: 'Трёхмерный кусок морской карты с шахматными фигурами',
  hint: 'Один палец вращает, два приближают. Коснитесь фигуры, потом клетки.',
  look: 'Стиль',
  looks: { study: 'Кабинет', lagoon: 'Лагуна', dusk: 'Закат' },
  variations: 'Вариации',
  /** What the added part of a variation means. */
  about: {
    bastion: 'Бастион вместо ладьи: пока стоит, щит держит удар.',
    thunderer: 'Громобой вместо ладьи: стреляет навесом.',
    petrel: 'Буревестник вместо коня: иногда прыгает вдвое дальше.',
    siren: 'Сирена вместо коня: притягивает чужую фигуру.',
    mockingbird: 'Пересмешник вместо слона: умеет то же, что фигура рядом.',
    frost: 'Стужа вместо слона: замораживает на ход.',
  } as Record<string, string>,
  play: 'Показ',
  stop: 'Стоп',
  fog: 'Туман',
  home: 'Камера',
  speed: '{frames} к/с, чёткость {dense}',
  unsupported: 'Этот браузер не показывает 3D.',
  failed: 'Картинка не собралась. Обновите страницу.',
  toSea: 'К морской карте',
};
