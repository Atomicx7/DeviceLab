import type { DeviceSnapshot, TestCategory } from './types'

export type SupportLevel = 'supported' | 'limited' | 'unsupported'

export interface SupportResult {
  level: SupportLevel
  reason?: string
}

export interface DiagnosticTestDefinition {
  id: string
  title: string
  category: TestCategory
  description: string
  duration: string
  checkSupport: (device: DeviceSnapshot) => SupportResult
}

const tests = new Map<string, DiagnosticTestDefinition>()

export function registerTests(definitions: DiagnosticTestDefinition[]): void {
  for (const definition of definitions) {
    if (!definition.id || !definition.title) throw new Error('A registered test needs an id and title')
    tests.set(definition.id, definition)
  }
}

export function getTest(id: string): DiagnosticTestDefinition | undefined {
  return tests.get(id)
}

export function getRegisteredTests(category?: TestCategory): DiagnosticTestDefinition[] {
  const definitions = [...tests.values()]
  return category ? definitions.filter((definition) => definition.category === category) : definitions
}
