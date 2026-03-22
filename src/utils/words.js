export const wordLists = {
  easy: [
    'cat', 'dog', 'fish', 'bird', 'cow', 'pig', 'duck', 'frog', 'bee', 'ant',
    'car', 'tree', 'house', 'sun', 'moon', 'star', 'boat', 'bus', 'hat', 'cup',
    'pizza', 'apple', 'cake', 'bread', 'egg', 'ice cream', 'cookie', 'banana',
    'ball', 'book', 'door', 'key', 'bell', 'lamp', 'chair', 'bed', 'clock',
    'flower', 'cloud', 'rain', 'snow', 'fire', 'heart', 'smile', 'eye',
    'hand', 'shoe', 'sock', 'ring', 'kite', 'drum', 'flag', 'leaf', 'rock',
    'tent', 'gift', 'crown', 'sword', 'worm', 'snail', 'mouse', 'shark',
  ],
  medium: [
    'bicycle', 'airplane', 'castle', 'rainbow', 'guitar', 'camera',
    'lighthouse', 'volcano', 'fireworks', 'skateboard', 'penguin', 'dolphin',
    'octopus', 'elephant', 'giraffe', 'crocodile', 'butterfly', 'spider',
    'dragon', 'unicorn', 'mermaid', 'pirate', 'ninja', 'robot', 'alien',
    'spaceship', 'telescope', 'microscope', 'compass', 'treasure',
    'waterfall', 'mountain', 'island', 'bridge', 'windmill', 'igloo',
    'pyramid', 'submarine', 'helicopter', 'parachute', 'trampoline',
    'snowman', 'scarecrow', 'jellyfish', 'seahorse', 'peacock', 'flamingo',
    'porcupine', 'kangaroo', 'koala', 'cactus', 'tornado', 'anchor',
    'binoculars', 'hourglass', 'chandelier', 'typewriter',
  ],
  hard: [
    'friendship', 'music', 'cold', 'happy', 'windy', 'gravity', 'silence',
    'freedom', 'jealousy', 'time', 'dream', 'hope', 'chaos', 'peace',
    'nostalgia', 'courage', 'wisdom', 'evolution', 'democracy', 'karma',
    'astronaut', 'rollercoaster', 'constellation', 'archaeology',
    'transparency', 'bioluminescence', 'camouflage', 'photosynthesis',
    'hibernation', 'migration', 'ecosystem', 'magnetism', 'reflection',
    'illusion', 'paradox', 'metamorphosis', 'symphony', 'architecture',
    'civilization', 'revolution', 'philosophy', 'imagination', 'perspective',
    'claustrophobia', 'déjà vu', 'sarcasm', 'procrastination', 'ambition',
    'serendipity', 'pandemonium', 'renaissance', 'encryption',
  ],
}

export function getRandomWords(difficulty, count = 2) {
  const list = [...wordLists[difficulty]]
  const words = []
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * list.length)
    words.push(list[idx])
    list.splice(idx, 1)
  }
  return words
}

export function levenshteinDistance(a, b) {
  const matrix = Array.from({ length: b.length + 1 }, (_, i) =>
    Array.from({ length: a.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  )
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      matrix[i][j] =
        b[i - 1] === a[j - 1]
          ? matrix[i - 1][j - 1]
          : Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1)
    }
  }
  return matrix[b.length][a.length]
}

export function calcSpeedBonus(timeLeft, drawTime = 30) {
  if (timeLeft <= 0) return 0
  // 1-5 bonus points based on how much time was left
  return Math.min(5, Math.ceil((timeLeft / drawTime) * 5))
}

export function scoreGuess(guess, actual, drawerTimeLeft = 0, drawTime = 30) {
  const g = guess.trim().toLowerCase().replace(/\s+/g, '')
  const a = actual.trim().toLowerCase().replace(/\s+/g, '')
  const speed = calcSpeedBonus(drawerTimeLeft, drawTime)

  if (g === a) {
    const total = 10 + speed
    return {
      points: total,
      basePoints: 10,
      speedBonus: speed,
      label: speed > 0 ? `Exact match! +${speed} speed` : 'Exact match!',
    }
  }
  const dist = levenshteinDistance(g, a)
  const maxLen = Math.max(g.length, a.length)
  if (dist <= Math.max(1, Math.floor(maxLen * 0.3))) {
    const total = 5 + speed
    return {
      points: total,
      basePoints: 5,
      speedBonus: speed,
      label: speed > 0 ? `Close enough! +${speed} speed` : 'Close enough!',
    }
  }
  return { points: 0, basePoints: 0, speedBonus: 0, label: 'Not quite...' }
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)]
  return code
}
