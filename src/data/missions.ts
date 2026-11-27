import { DuetMission } from '../types/game';

/**
 * Official Codenames Duet Mission Map (from Russian GaGa Games rulebook p. 8)
 * First number = time tokens (turns), Second number = allowed mistakes
 */
export const DUET_MISSIONS: DuetMission[] = [
  { id: 'prague', name: 'Прага', turns: 9, mistakes: 9, x: 50, y: 24, connectsTo: ['berlin', 'moscow', 'cairo'], starter: true },
  { id: 'berlin', name: 'Берлин', turns: 11, mistakes: 2, x: 34, y: 18, connectsTo: ['prague', 'london', 'monte_carlo'] },
  { id: 'moscow', name: 'Москва', turns: 8, mistakes: 8, x: 66, y: 18, connectsTo: ['prague', 'yakutsk', 'baghdad'] },
  { id: 'cairo', name: 'Каир', turns: 9, mistakes: 5, x: 52, y: 44, connectsTo: ['prague', 'vatican', 'baghdad', 'cape_town'] },

  { id: 'monte_carlo', name: 'Монте-Карло', turns: 9, mistakes: 0, x: 36, y: 34, connectsTo: ['berlin', 'vatican', 'paris'] },
  { id: 'vatican', name: 'Ватикан', turns: 8, mistakes: 0, x: 42, y: 46, connectsTo: ['monte_carlo', 'cairo', 'madrid'] },
  { id: 'london', name: 'Лондон', turns: 10, mistakes: 2, x: 22, y: 22, connectsTo: ['berlin', 'montreal', 'paris'] },
  { id: 'paris', name: 'Париж', turns: 11, mistakes: 0, x: 26, y: 36, connectsTo: ['london', 'monte_carlo', 'madrid'] },
  { id: 'madrid', name: 'Мадрид', turns: 10, mistakes: 0, x: 24, y: 50, connectsTo: ['paris', 'vatican', 'casablanca'] },
  { id: 'casablanca', name: 'Касабланка', turns: 9, mistakes: 3, x: 30, y: 64, connectsTo: ['madrid', 'bogota', 'cape_town'] },

  { id: 'montreal', name: 'Монреаль', turns: 9, mistakes: 2, x: 10, y: 28, connectsTo: ['london', 'los_alamos'] },
  { id: 'los_alamos', name: 'Лос-Аламос', turns: 8, mistakes: 2, x: 8, y: 44, connectsTo: ['montreal', 'washington'] },
  { id: 'washington', name: 'Вашингтон', turns: 7, mistakes: 2, x: 14, y: 58, connectsTo: ['los_alamos', 'bogota'] },
  { id: 'bogota', name: 'Богота', turns: 8, mistakes: 3, x: 18, y: 74, connectsTo: ['washington', 'casablanca', 'rio'] },
  { id: 'rio', name: 'Рио-де-Жанейро', turns: 7, mistakes: 3, x: 28, y: 86, connectsTo: ['bogota'] },

  { id: 'cape_town', name: 'Кейптаун', turns: 10, mistakes: 1, x: 48, y: 78, connectsTo: ['cairo', 'casablanca'] },
  { id: 'baghdad', name: 'Багдад', turns: 8, mistakes: 5, x: 64, y: 40, connectsTo: ['moscow', 'cairo', 'dubai', 'mumbai'] },
  { id: 'dubai', name: 'Дубай', turns: 7, mistakes: 5, x: 62, y: 56, connectsTo: ['baghdad', 'mumbai'] },
  { id: 'mumbai', name: 'Мумбаи', turns: 6, mistakes: 5, x: 70, y: 64, connectsTo: ['baghdad', 'dubai', 'bangkok', 'singapore'] },
  { id: 'yakutsk', name: 'Якутск', turns: 8, mistakes: 4, x: 82, y: 18, connectsTo: ['moscow', 'tokyo', 'shanghai'] },
  { id: 'tokyo', name: 'Токио', turns: 8, mistakes: 1, x: 92, y: 34, connectsTo: ['yakutsk', 'shanghai', 'sydney'] },
  { id: 'shanghai', name: 'Шанхай', turns: 7, mistakes: 4, x: 82, y: 38, connectsTo: ['yakutsk', 'tokyo', 'hong_kong'] },
  { id: 'hong_kong', name: 'Гонконг', turns: 6, mistakes: 4, x: 84, y: 54, connectsTo: ['shanghai', 'bangkok'] },
  { id: 'bangkok', name: 'Бангкок', turns: 7, mistakes: 7, x: 76, y: 68, connectsTo: ['mumbai', 'hong_kong', 'singapore'] },
  { id: 'singapore', name: 'Сингапур', turns: 6, mistakes: 6, x: 78, y: 82, connectsTo: ['mumbai', 'bangkok', 'sydney'] },
  { id: 'sydney', name: 'Сидней', turns: 9, mistakes: 1, x: 90, y: 84, connectsTo: ['tokyo', 'singapore'] },
];
