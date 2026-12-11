import type { InspectionReport } from './types'

const DB_NAME = 'testmydevice-local'
const DB_VERSION = 1
const STORE_NAME = 'reports'
const FALLBACK_KEY = 'testmydevice.reports.v1'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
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
  try {
    const value = window.localStorage.getItem(FALLBACK_KEY)
    return value ? (JSON.parse(value) as InspectionReport[]) : []
  } catch {
    return []
  }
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

export async function listReports(): Promise<InspectionReport[]> {
  try {
    const database = await openDatabase()
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const request = transaction.objectStore(STORE_NAME).getAll()
    const reports = await new Promise<InspectionReport[]>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result as InspectionReport[])
      request.onerror = () => reject(request.error)
    })
    database.close()
    const merged = new Map([...readFallback(), ...reports].map((report) => [report.id, report]))
    return [...merged.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  } catch {
    return readFallback().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }
}

export async function getReport(id: string): Promise<InspectionReport | undefined> {
  try {
    const database = await openDatabase()
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const request = transaction.objectStore(STORE_NAME).get(id)
    const report = await new Promise<InspectionReport | undefined>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result as InspectionReport | undefined)
      request.onerror = () => reject(request.error)
    })
    database.close()
    return report ?? readFallback().find((item) => item.id === id)
  } catch {
    return readFallback().find((report) => report.id === id)
  }
}

export async function saveReport(report: InspectionReport): Promise<void> {
  try {
    const database = await openDatabase()
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).put(report)
    await waitForTransaction(transaction)
    database.close()
  } catch {
    const reports = readFallback().filter((existing) => existing.id !== report.id)
    writeFallback([...reports, report])
  }
}

export async function deleteReport(id: string): Promise<void> {
  try {
    const database = await openDatabase()
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).delete(id)
    await waitForTransaction(transaction)
    database.close()
  } catch {
    // Keep using the browser-local fallback if IndexedDB is unavailable.
  }
  try {
    writeFallback(readFallback().filter((report) => report.id !== id))
  } catch {
    // IndexedDB deletion may still have succeeded even if local storage is disabled.
  }
}

export async function clearReports(): Promise<void> {
  try {
    const database = await openDatabase()
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).clear()
    await waitForTransaction(transaction)
    database.close()
  } catch {
    // The fallback is cleared below.
  }
  try {
    window.localStorage.removeItem(FALLBACK_KEY)
  } catch {
    // IndexedDB may still have been cleared if local storage is disabled.
  }
}
