import {
  collection,
  doc,
  type CollectionReference,
  type DocumentData,
  type DocumentReference,
} from "firebase/firestore"

import { db } from "@/lib/firebase"

export function tasksCollection(userId: string): CollectionReference<DocumentData> {
  return collection(db, "users", userId, "tasks")
}

export function taskDoc(userId: string, taskId: string): DocumentReference<DocumentData> {
  return doc(db, "users", userId, "tasks", taskId)
}

export function reportsCollection(userId: string): CollectionReference<DocumentData> {
  return collection(db, "users", userId, "reports")
}

export function reportDoc(userId: string, reportId: string): DocumentReference<DocumentData> {
  return doc(db, "users", userId, "reports", reportId)
}

export function tagsCollection(userId: string): CollectionReference<DocumentData> {
  return collection(db, "users", userId, "tags")
}

export function tagDoc(userId: string, tagId: string): DocumentReference<DocumentData> {
  return doc(db, "users", userId, "tags", tagId)
}

export function settingsDoc(userId: string, settingsId: string): DocumentReference<DocumentData> {
  return doc(db, "users", userId, "settings", settingsId)
}
