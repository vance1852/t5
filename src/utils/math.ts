export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function rand(): number {
  return Math.random()
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function randomRange(min: number, max: number): number {
  return Math.random() * (max - min) + min
}

export function normalRandom(mean: number = 0, std: number = 1): number {
  let u1 = 0
  let u2 = 0
  while (u1 === 0) u1 = Math.random()
  while (u2 === 0) u2 = Math.random()
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2)
  return z * std + mean
}

export interface MixtureComponent {
  mean: number
  std: number
  weight: number
}

export function mixtureNormalRandom(components: MixtureComponent[]): number {
  const totalWeight = components.reduce((sum, c) => sum + c.weight, 0)
  let r = Math.random() * totalWeight
  for (const c of components) {
    r -= c.weight
    if (r <= 0) {
      return normalRandom(c.mean, c.std)
    }
  }
  const last = components[components.length - 1]
  return normalRandom(last.mean, last.std)
}

export function betaRandom(alpha: number, beta: number): number {
  const ga = gammaRandom(alpha, 1)
  const gb = gammaRandom(beta, 1)
  return ga / (ga + gb)
}

function gammaRandom(shape: number, scale: number): number {
  if (shape < 1) {
    return gammaRandom(shape + 1, scale) * Math.pow(Math.random(), 1 / shape)
  }
  const d = shape - 1 / 3
  const c = 1 / Math.sqrt(9 * d)
  while (true) {
    let x, v
    do {
      x = normalRandom()
      v = 1 + c * x
    } while (v <= 0)
    v = v * v * v
    const u = Math.random()
    if (u < 1 - 0.0331 * (x * x) * (x * x)) {
      return d * v * scale
    }
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) {
      return d * v * scale
    }
  }
}
