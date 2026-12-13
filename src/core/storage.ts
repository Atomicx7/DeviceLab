import type { InspectionReport } from './types'

const DB_NAME = 'testmydevice-local'
const DB_VERSION = 1
const STORE_NAME = 'reports'
const FALLBACK_KEY = 'testmydevice.reports.v1'

export class ReportStorageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ReportStorageError'
  }
}

function hasIndexedDb(): boolean {
  return typeof window.indexedDB?.open === 'function'
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB is unavailable'))
      return
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('createdAt', 'createdAt')
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open local report storage'))
    request.onblocked = () => reject(new Error('Local report storage is blocked'))
  })
}

function readFallback(): InspectionReport[] {
  const value = window.localStorage.getItem(FALLBACK_KEY)
  if (!value) return []
  const parsed: unknown = JSON.parse(value)
  if (!Array.isArray(parsed)) throw new Error('The local report backup is not a list')
  return parsed as InspectionReport[]
}

function writeFallback(reports: InspectionReport[]): void {
  window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(reports))
}

function waitForTransaction(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('Local report write failed'))
    transaction.onabort = () => reject(transaction.error ?? new Error('Local report write was cancelled'))
  })
}

async function indexedDbList(): Promise<InspectionReport[]> {
  const database = await openDatabase()
  try {
    const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll()
    return await new Promise<InspectionReport[]>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result as InspectionReport[])
      request.onerror = () => reject(request.error ?? new Error('Could not read local reports'))
    })
  } finally {
    database.close()
  }
}

async function indexedDbGet(id: string): Promise<InspectionReport | undefined> {
  const database = await openDatabase()
  try {
    const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id)
    return await new Promise<InspectionReport | undefined>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result as InspectionReport | undefined)
      request.onerror = () => reject(request.error ?? new Error('Could not read this report'))
    })
  } finally {
    database.close()
  }
}

async function indexedDbWrite(report: InspectionReport): Promise<void> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).put(report)
    await waitForTransaction(transaction)
  } finally {
    database.close()
  }
}

async function indexedDbDelete(id?: string): Promise<void> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    if (id) transaction.objectStore(STORE_NAME).delete(id)
    else transaction.objectStore(STORE_NAME).clear()
    await waitForTransaction(transaction)
  } finally {
    database.close()
  }
}

function mergeReports(primary: InspectionReport[], fallback: InspectionReport[]): InspectionReport[] {
  const merged = new Map([...fallback, ...primary].map((report) => [report.id, report]))
  return [...merged.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export interface ReportListResult {
  reports: InspectionReport[]
  warning?: string
}

export async function loadReports(): Promise<ReportListResult> {
  let databaseReports: InspectionReport[] | undefined
  let fallbackReports: InspectionReport[] | undefined
  let databaseError: unknown
  let fallbackError: unknown

  try { databaseReports = await indexedDbList() } catch (error) { databaseError = error }
  try { fallbackReports = readFallback() } catch (error) { fallbackError = error }

  if (databaseReports && fallbackReports) return { reports: mergeReports(databaseReports, fallbackReports) }
  if (databaseReports) return {
    reports: mergeReports(databaseReports, []),
    warning: 'IndexedDB reports are available, but the fallback store could not be checked. Some older reports may not be shown.',
  }
  if (fallbackReports) {
    if (!hasIndexedDb() || messageOf(databaseError).includes('unavailable')) return { reports: mergeReports([], fallbackReports) }
    return {
      reports: mergeReports([], fallbackReports),
      warning: 'IndexedDB could not be read. Showing fallback reports only; this list may be incomplete. Export a backup and check browser storage settings.',
    }
  }

  throw new ReportStorageError(`Saved reports could not be read. IndexedDB: ${messageOf(databaseError)} Local storage: ${messageOf(fallbackError)}`)
}

export async function listReports(): Promise<InspectionReport[]> {
  return (await loadReports()).reports
}

export async function getReport(id: string): Promise<InspectionReport | undefined> {
  let databaseReport: InspectionReport | undefined
  let databaseReadSucceeded = false
  let databaseError: unknown
  try {
    databaseReport = await indexedDbGet(id)
    databaseReadSucceeded = true
    if (databaseReport) return databaseReport
  } catch (error) {
    databaseError = error
  }

  try {
    const fallbackReport = readFallback().find((report) => report.id === id)
    if (fallbackReport) return fallbackReport
    if (databaseReadSucceeded) return undefined
    throw new ReportStorageError(`This report could not be read. IndexedDB: ${messageOf(databaseError)} Local storage: no matching report was found.`)
  } catch (error) {
    if (error instanceof ReportStorageError) throw error
    if (databaseReadSucceeded) return undefined
    throw new ReportStorageError(`This report could not be read. IndexedDB: ${messageOf(databaseError)} Local storage: ${messageOf(error)}`)
  }
}

export async function saveReport(report: InspectionReport): Promise<void> {
  try {
    await indexedDbWrite(report)
  } catch (databaseError) {
    try {
      const reports = readFallback().filter((existing) => existing.id !== report.id)
      writeFallback([...reports, report])
    } catch (fallbackError) {
      throw new ReportStorageError(`The report could not be saved. IndexedDB: ${messageOf(databaseError)} Local storage: ${messageOf(fallbackError)}`)
    }
  }
}

export async function deleteReport(id: string): Promise<void> {
  let databaseDeleted = false
  let databaseError: unknown
  try {
    await indexedDbDelete(id)
    databaseDeleted = true
  } catch (error) {
    databaseError = error
  }

  let fallbackDeleted = false
  let fallbackError: unknown
  try {
    writeFallback(readFallback().filter((report) => report.id !== id))
    fallbackDeleted = true
  } catch (error) {
    fallbackError = error
  }

  if (databaseDeleted && fallbackDeleted) return
  if (!databaseDeleted && fallbackDeleted && (!hasIndexedDb() || messageOf(databaseError).includes('unavailable'))) return
  throw new ReportStorageError(`The report could not be removed from every local store. IndexedDB: ${messageOf(databaseError)} Local storage: ${messageOf(fallbackError)}`)
}

export async function clearReports(): Promise<void> {
  let databaseCleared = false
  let databaseError: unknown
  try {
    await indexedDbDelete()
    databaseCleared = true
  } catch (error) {
    databaseError = error
  }

  let fallbackCleared = false
  let fallbackError: unknown
  try {
    window.localStorage.removeItem(FALLBACK_KEY)
    fallbackCleared = true
  } catch (error) {
    fallbackError = error
  }

  if (databaseCleared && fallbackCleared) return
  if (!databaseCleared && fallbackCleared && (!hasIndexedDb() || messageOf(databaseError).includes('unavailable'))) return
  throw new ReportStorageError(`Reports could not be cleared from every local store. IndexedDB: ${messageOf(databaseError)} Local storage: ${messageOf(fallbackError)}`)
}

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message
  return error ? String(error) : 'unavailable'
}
