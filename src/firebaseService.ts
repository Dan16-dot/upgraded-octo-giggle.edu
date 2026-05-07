import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  getDoc,
  Timestamp 
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { Student } from './types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const firebaseService = {
  // --- Students ---
  subscribeToStudents(callback: (students: Student[]) => void) {
    if (!auth.currentUser) return () => {};
    
    const path = `teachers/${auth.currentUser.uid}/students`;
    const q = query(collection(db, path));
    
    return onSnapshot(q, (snapshot) => {
      const students = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as Student[];
      callback(students);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  async addStudent(student: Student) {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const path = `teachers/${auth.currentUser.uid}/students`;
    try {
      await setDoc(doc(db, path, student.id), {
        ...student,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${student.id}`);
    }
  },

  async updateStudent(studentId: string, data: Partial<Student>) {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const path = `teachers/${auth.currentUser.uid}/students/${studentId}`;
    try {
      await updateDoc(doc(db, path), {
        ...data,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteStudent(studentId: string) {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const path = `teachers/${auth.currentUser.uid}/students/${studentId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // --- Assignments ---
  subscribeToAssignments(callback: (assignments: any[]) => void) {
    if (!auth.currentUser) return () => {};
    
    const path = `teachers/${auth.currentUser.uid}/assignments`;
    const q = query(collection(db, path));
    
    return onSnapshot(q, (snapshot) => {
      const assignments = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          date: data.date?.toDate() || new Date(data.date) // Handle both FireStore Timestamp and fallback
        };
      });
      callback(assignments);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  async addAssignment(assignment: any) {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const path = `teachers/${auth.currentUser.uid}/assignments`;
    try {
      await setDoc(doc(db, path, assignment.id), {
        ...assignment,
        date: Timestamp.fromDate(new Date(assignment.date)),
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${assignment.id}`);
    }
  },

  async removeAssignment(id: string) {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const path = `teachers/${auth.currentUser.uid}/assignments/${id}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // --- Profile ---
  async syncTeacherProfile() {
    if (!auth.currentUser) return null;
    const path = `teachers/${auth.currentUser.uid}`;
    try {
      const snap = await getDoc(doc(db, path));
      const now = Timestamp.now();
      if (!snap.exists()) {
        const initialData = {
          uid: auth.currentUser.uid,
          email: auth.currentUser.email,
          name: auth.currentUser.displayName || 'Profesor',
          lastLogin: now,
          previousLogin: null
        };
        await setDoc(doc(db, path), initialData);
        return initialData;
      } else {
        const data = snap.data();
        const updatedData = {
          previousLogin: data.lastLogin,
          lastLogin: now
        };
        await updateDoc(doc(db, path), updatedData);
        return { ...data, ...updatedData };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
      return null;
    }
  },

  // --- Observations ---
  subscribeToObservations(studentId: string, callback: (obs: any[]) => void) {
    if (!auth.currentUser) return () => {};
    const path = `teachers/${auth.currentUser.uid}/students/${studentId}/observations`;
    const q = query(collection(db, path));
    return onSnapshot(q, (snapshot) => {
      const obs = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id,
        date: doc.data().date?.toDate() || new Date(doc.data().date)
      }));
      callback(obs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  async addObservation(studentId: string, content: string) {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const path = `teachers/${auth.currentUser.uid}/students/${studentId}/observations`;
    const id = crypto.randomUUID();
    try {
      await setDoc(doc(db, path, id), {
        id,
        content,
        date: Timestamp.now(),
        teacherId: auth.currentUser.uid
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
    }
  },

  // --- Attendance ---
  subscribeToAttendance(date: string, callback: (records: any[]) => void) {
    if (!auth.currentUser) return () => {};
    const path = `teachers/${auth.currentUser.uid}/attendance`;
    // We fetch records for the specific date
    const q = query(collection(db, path)); // Simple for demo, ideally filter by date if many records
    return onSnapshot(q, (snapshot) => {
      const records = snapshot.docs
        .map(doc => doc.data())
        .filter(r => r.date === date);
      callback(records);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  async saveAttendance(studentId: string, date: string, status: 'present' | 'absent') {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const id = `${studentId}_${date}`;
    const path = `teachers/${auth.currentUser.uid}/attendance`;
    console.log(`Guardando asistencia para ${studentId}: ${status} en ${id}`);
    try {
      await setDoc(doc(db, path, id), {
        id,
        studentId,
        date,
        status,
        updatedAt: Timestamp.now()
      });
      console.log('Asistencia guardada con éxito');
    } catch (error) {
      console.error('Error al guardar asistencia:', error);
      handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
    }
  }
};
