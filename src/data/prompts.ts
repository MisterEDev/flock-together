export const PROMPT_BANK: readonly string[] = [
  'Name something you would find at a picnic.',
  'Name a food that tastes better cold.',
  'Name something people do when it rains.',
  'Name an animal you would not want as a pet.',
  'Name a snack you would bring on a road trip.',
  'Name something you always lose at home.',
  'Name a place where people whisper.',
  'Name a drink you would order at breakfast.',
  'Name an excuse people use for being late.',
  'Name something you keep in your fridge.',
  'Name a song everyone knows the chorus to.',
  'Name something you would pack for the beach.',
  'Name a chore people avoid doing.',
  'Name something that is always in a car.',
  'Name a flavor of ice cream.',
  'Name something you do before going to bed.',
  'Name a smell that reminds you of home.',
  'Name something you would find in a junk drawer.',
  'Name a word you might shout at a game.',
  'Name a topping that belongs on pizza.',
  'Name something that is hard to open.',
  'Name a fictional place you would like to visit.',
  'Name a color people wear in summer.',
  'Name something you can do with a paper clip.',
  'Name a sound you hear in the morning.',
  'Name a sport that is hard to watch for beginners.',
  'Name something that comes in pairs.',
  'Name a gift you would give a new neighbor.',
  'Name something you would do with a free afternoon.',
  'Name a food that is better with sauce.',
  'Name a place where you have to be quiet.',
  'Name something that gets stuck in your teeth.',
  'Name a reason to leave a party early.',
  'Name an item you would bring to a desert island.',
  'Name something people collect.',
  'Name a drink that is better warm.',
  'Name something you would find in a garden.',
  'Name a movie everyone has seen.',
  'Name something that makes you laugh.',
  'Name a job that requires a uniform.',
]

export function drawUnusedPrompt(
  usedPrompts: Set<string>,
  random: () => number = Math.random,
): string {
  const available = PROMPT_BANK.filter((prompt) => !usedPrompts.has(prompt))
  const pool = available.length > 0 ? available : PROMPT_BANK

  if (available.length === 0) {
    usedPrompts.clear()
  }

  const boundedRandom = Math.min(Math.max(random(), 0), 0.999999)
  const prompt = pool[Math.floor(boundedRandom * pool.length)]
  usedPrompts.add(prompt)
  return prompt
}
