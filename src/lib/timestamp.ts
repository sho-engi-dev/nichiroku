import { Timestamp } from "firebase/firestore"

export function toDate(value: Timestamp): Date {
  return value.toDate()
}

export function toDateOrNull(value: Timestamp | null | undefined): Date | null {
  return value ? value.toDate() : null
}

export function toTimestamp(value: Date): Timestamp {
  return Timestamp.fromDate(value)
}

export function toTimestampOrNull(value: Date | null | undefined): Timestamp | null {
  return value ? Timestamp.fromDate(value) : null
}
