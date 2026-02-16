export const delay = (ms) =>
  new Promise(resolve => setTimeout(resolve, ms));


export const randomDelay = (minMs, maxMs) => {
  if (minMs > maxMs) {
    throw new Error('minMs cannot be greater than maxMs');
  }

  const delayMs =
    Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;

  return new Promise(resolve => setTimeout(resolve, delayMs));
};
